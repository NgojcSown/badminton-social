// MOCK payment webhook (ITA-37, sandbox only). The local sandbox checkout page posts a JSON event signed with
// HMAC-SHA256 (hex) in the `x-signature` header. The function verifies the signature, then calls the
// service-role-only RPC `apply_payment_event`, which is idempotent (a replayed event id changes nothing).
// Same scheme as `signWebhookBody` / `MockPaymentProvider` in packages/core/src/payments.ts.
// No external network call is made anywhere in this function.
import { createClient } from "npm:@supabase/supabase-js@2";

const EVENT_TYPES = ["succeeded", "failed", "cancelled"];
const LOCAL_DEV_SECRET = "local-sandbox-webhook-secret";

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

function secret(): string | null {
  const fromEnv = Deno.env.get("PAYMENT_WEBHOOK_SECRET");
  if (fromEnv) return fromEnv;
  // The built-in secret is only for the local stack (kong host); anywhere else a secret must be configured.
  const url = Deno.env.get("SUPABASE_URL") ?? "";
  return /^https?:\/\/(kong|127\.0\.0\.1|localhost)(:|\/|$)/.test(url) ? LOCAL_DEV_SECRET : null;
}

async function hmacHex(key: string, body: string): Promise<string> {
  const enc = new TextEncoder();
  const k = await crypto.subtle.importKey(
    "raw",
    enc.encode(key),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", k, enc.encode(body));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("");
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json(405, { error: "method_not_allowed" });
  const key = secret();
  if (!key) return json(500, { error: "webhook_secret_not_configured" });

  const raw = await req.text();
  const signature = (req.headers.get("x-signature") ?? "").toLowerCase();
  if (!signature || !safeEqual(await hmacHex(key, raw), signature)) {
    return json(401, { error: "invalid_signature" });
  }

  let event: { event_id?: unknown; provider_ref?: unknown; type?: unknown };
  try {
    event = JSON.parse(raw);
  } catch {
    return json(400, { error: "invalid_body" });
  }
  if (
    typeof event.event_id !== "string" ||
    typeof event.provider_ref !== "string" ||
    typeof event.type !== "string" ||
    !EVENT_TYPES.includes(event.type)
  ) {
    return json(400, { error: "invalid_body" });
  }

  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );
  const { data, error } = await admin.rpc("apply_payment_event", {
    p_provider_ref: event.provider_ref,
    p_event_id: event.event_id,
    p_event: event.type,
    p_payload: { source: "payment-webhook" },
  });
  if (error) return json(error.message === "invalid_input" ? 400 : 500, { error: error.message });
  if (data === "unknown_payment") return json(404, { error: "unknown_payment" });
  return json(200, { result: data });
});
