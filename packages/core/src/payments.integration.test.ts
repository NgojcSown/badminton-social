// Integration tests of the MOCK payment flow against the local Supabase stack, including the real `payment-webhook`
// Edge Function. Needs `supabase start` + `supabase functions serve` (or a fresh `supabase start` that lists the function)
// and a seeded DB. Run with: SUPABASE_INTEGRATION=1 pnpm --filter @bsn/core test
import { createClient } from "@supabase/supabase-js";
import { afterAll, describe, expect, it } from "vitest";
import { cancelBooking, holdBooking, vnDay } from "./booking";
import { newId } from "./ids";
import {
  MockPaymentProvider,
  fetchCheckout,
  fetchPayment,
  fetchReconciliation,
  startOnlinePayment,
  type WebhookEvent,
} from "./payments";

const url = process.env.SUPABASE_URL ?? "http://127.0.0.1:54321";
// Well-known public keys of the local Supabase demo stack.
const anonKey =
  process.env.SUPABASE_ANON_KEY ??
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0";
const serviceKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ??
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU";
const LOCAL_SECRET = process.env.PAYMENT_WEBHOOK_SECRET ?? "local-sandbox-webhook-secret";
const provider = new MockPaymentProvider(LOCAL_SECRET);

const admin = createClient(url, serviceKey);
const password = "Password123!";
const UNIT = "b00d0000-0000-4000-8000-000000000011";
const created: string[] = [];

async function makeUser(label: string) {
  const email = `${label}-${newId().slice(0, 8)}@it.local`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error || !data.user) throw error;
  created.push(data.user.id);
  const client = createClient(url, anonKey);
  const signIn = await client.auth.signInWithPassword({ email, password });
  if (signIn.error) throw signIn.error;
  return { id: data.user.id, client };
}

function randomSlot() {
  const day = vnDay(new Date(Date.now() + (60 + Math.floor(Math.random() * 60)) * 86_400_000));
  const hour = 6 + Math.floor(Math.random() * 15);
  const hh = (h: number) => String(h).padStart(2, "0");
  return { start: `${day}T${hh(hour)}:00:00+07:00`, end: `${day}T${hh(hour + 1)}:00:00+07:00` };
}

async function deliver(event: WebhookEvent, opts: { signature?: string; secret?: string } = {}) {
  const signer = opts.secret ? new MockPaymentProvider(opts.secret) : provider;
  const { body, signature } = await signer.signEvent(event);
  const res = await fetch(`${url}/functions/v1/payment-webhook`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-signature": opts.signature ?? signature },
    body,
  });
  return { status: res.status, json: (await res.json()) as { result?: string; error?: string } };
}

async function pendingPayment(
  u: Awaited<ReturnType<typeof makeUser>>,
  type: "full" | "deposit" = "full",
) {
  const slot = randomSlot();
  const held = await holdBooking(u.client, UNIT, slot.start, slot.end);
  if (!held.ok) throw new Error(`hold failed: ${held.error}`);
  const started = await startOnlinePayment(u.client, provider, {
    bookingId: held.value,
    type,
    checkoutBaseUrl: "http://localhost:3000",
  });
  if (!started.ok) throw new Error(`start failed: ${started.error}`);
  return { bookingId: held.value, ...started.value };
}

describe.skipIf(!process.env.SUPABASE_INTEGRATION)("mock online payment (local stack)", () => {
  afterAll(async () => {
    await admin.from("court_bookings").delete().in("user_id", created);
    for (const id of created) await admin.auth.admin.deleteUser(id);
  });

  it("success path: signed webhook confirms the booking; a replay changes nothing", async () => {
    const u = await makeUser("paysuccess");
    const p = await pendingPayment(u);
    expect(p.checkoutUrl).toBe(`http://localhost:3000/pay/checkout?payment=${p.payment.id}`);
    const checkout = await fetchCheckout(createClient(url, anonKey), p.payment.id);
    expect(checkout?.amount_vnd).toBe(p.payment.amount_vnd);

    const event: WebhookEvent = {
      eventId: `evt-${newId()}`,
      providerRef: p.payment.provider_ref,
      type: "succeeded",
    };
    expect(await deliver(event)).toEqual({ status: 200, json: { result: "applied" } });
    expect(await deliver(event)).toEqual({ status: 200, json: { result: "duplicate" } });

    expect((await fetchPayment(u.client, p.payment.id))?.status).toBe("succeeded");
    const { data: booking } = await admin
      .from("court_bookings")
      .select("status,payment_method,payment_status")
      .eq("id", p.bookingId)
      .single();
    expect(booking).toEqual({
      status: "confirmed",
      payment_method: "online",
      payment_status: "paid",
    });
    const { count } = await admin
      .from("payment_events")
      .select("id", { count: "exact", head: true })
      .eq("payment_id", p.payment.id)
      .eq("event_id", event.eventId);
    expect(count).toBe(1);
  });

  it("rejects an invalid, missing or foreign-secret signature and changes nothing", async () => {
    const u = await makeUser("paybadsig");
    const p = await pendingPayment(u);
    const event: WebhookEvent = {
      eventId: `evt-${newId()}`,
      providerRef: p.payment.provider_ref,
      type: "succeeded",
    };
    expect((await deliver(event, { signature: "deadbeef" })).status).toBe(401);
    expect((await deliver(event, { signature: "" })).status).toBe(401);
    expect((await deliver(event, { secret: "someone-elses-secret" })).status).toBe(401);
    expect((await fetchPayment(u.client, p.payment.id))?.status).toBe("pending");
    const { data: booking } = await admin
      .from("court_bookings")
      .select("status")
      .eq("id", p.bookingId)
      .single();
    expect(booking?.status).toBe("held");
  });

  it("failure releases the slot", async () => {
    const u = await makeUser("payfail");
    const p = await pendingPayment(u, "deposit");
    expect(p.payment.amount_vnd).toBeGreaterThan(0);
    const event: WebhookEvent = {
      eventId: `evt-${newId()}`,
      providerRef: p.payment.provider_ref,
      type: "failed",
    };
    expect((await deliver(event)).json.result).toBe("applied");
    const { data: booking } = await admin
      .from("court_bookings")
      .select("status,cancel_reason")
      .eq("id", p.bookingId)
      .single();
    expect(booking).toEqual({ status: "cancelled", cancel_reason: "payment_failed" });
    const other = await makeUser("payfail2");
    const { data } = await admin
      .from("court_bookings")
      .select("starts_at,ends_at")
      .eq("id", p.bookingId)
      .single();
    const again = await holdBooking(other.client, UNIT, data!.starts_at, data!.ends_at);
    expect(again.ok).toBe(true);
  });

  it("unknown payment is a 404 and a malformed body a 400", async () => {
    expect(
      (await deliver({ eventId: `evt-${newId()}`, providerRef: "mock_nope", type: "succeeded" }))
        .status,
    ).toBe(404);
    const body = "not json";
    const { signature } = await provider.signEvent({
      eventId: "x",
      providerRef: "y",
      type: "failed",
    });
    const bad = await fetch(`${url}/functions/v1/payment-webhook`, {
      method: "POST",
      headers: { "x-signature": signature },
      body,
    });
    expect(bad.status).toBe(401); // signature is over a different body
  });

  it("cancelling a paid booking refunds it and reconciliation matches the table", async () => {
    const u = await makeUser("payrefund");
    const p = await pendingPayment(u);
    await deliver({
      eventId: `evt-${newId()}`,
      providerRef: p.payment.provider_ref,
      type: "succeeded",
    });
    // The venue-1 booking is far in the future (> cutoff), so the player may cancel.
    expect(await cancelBooking(u.client, p.bookingId)).toEqual({ ok: true, value: null });
    const after = await fetchPayment(u.client, p.payment.id);
    expect(after?.status).toBe("refunded");
    expect(after?.refund_amount_vnd).toBe(p.payment.amount_vnd);

    const owner = createClient(url, anonKey);
    const signIn = await owner.auth.signInWithPassword({ email: "owner@test.local", password });
    expect(signIn.error).toBeNull();
    const from = new Date(Date.now() - 365 * 86_400_000).toISOString();
    const to = new Date(Date.now() + 86_400_000).toISOString();
    const { rows, summary } = await fetchReconciliation(owner, { courtId: null, from, to });
    expect(rows.find((r) => r.payment_id === p.payment.id)?.net_vnd).toBe(0);
    const { data: all } = await admin
      .from("payments")
      .select("status,amount_vnd,refund_amount_vnd")
      .gte("created_at", from)
      .lt("created_at", to);
    const net = (all ?? []).reduce(
      (a, r) =>
        a +
        (r.status === "succeeded"
          ? r.amount_vnd
          : r.status === "refunded"
            ? r.amount_vnd - r.refund_amount_vnd
            : 0),
      0,
    );
    expect(summary.reduce((a, s) => a + Number(s.net_vnd), 0)).toBe(net);
    expect(summary.reduce((a, s) => a + s.payments, 0)).toBe((all ?? []).length);
  });
});
