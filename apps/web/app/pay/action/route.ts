import { NextResponse, type NextRequest } from "next/server";
import {
  MockPaymentProvider,
  WEBHOOK_EVENT_TYPES,
  WEBHOOK_SIGNATURE_HEADER,
  fetchCheckout,
  newId,
} from "@bsn/core";
import { isAllowedReturnTo } from "../../../lib/payment-link";
import { webhookSecret } from "../../../lib/payment-server";
import { getServerClient } from "../../../lib/supabase/server";

/** Relative redirect: the browser keeps its own origin (127.0.0.1 vs localhost), so the session cookie still applies. */
const seeOther = (path: string) =>
  new NextResponse(null, { status: 303, headers: { location: path } });

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * SANDBOX checkout button handler. Signs a webhook event with the local secret (which never reaches the browser) and
 * posts it to the `payment-webhook` Edge Function, exactly as a real provider's server would, then goes to /pay/return.
 */
export async function POST(request: NextRequest) {
  const form = await request.formData();
  const payment = String(form.get("payment") ?? "");
  const outcome = WEBHOOK_EVENT_TYPES.find((t) => t === form.get("outcome"));
  const to = String(form.get("to") ?? "");
  if (!UUID.test(payment) || !outcome) return new NextResponse("Bad request", { status: 400 });

  const checkout = await fetchCheckout(await getServerClient(), payment);
  if (!checkout) return new NextResponse("Not found", { status: 404 });
  const secret = webhookSecret();
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!secret || !base) return new NextResponse("Webhook secret not configured", { status: 500 });

  const { body, signature } = await new MockPaymentProvider(secret).signEvent({
    eventId: `evt_${newId()}`,
    providerRef: checkout.provider_ref,
    type: outcome,
  });
  let failed: boolean;
  try {
    const res = await fetch(`${base.replace(/\/+$/, "")}/functions/v1/payment-webhook`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        [WEBHOOK_SIGNATURE_HEADER]: signature,
        apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
      },
      body,
      cache: "no-store",
    });
    failed = !res.ok;
  } catch {
    failed = true;
  }

  const back = new URLSearchParams({ payment });
  if (isAllowedReturnTo(to)) back.set("to", to);
  if (failed) back.set("error", "1");
  return seeOther(`${failed ? "/pay/checkout" : "/pay/return"}?${back.toString()}`);
}
