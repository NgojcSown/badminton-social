// MOCK online payment (ITA-37). Sandbox only: nothing here talks to a real payment provider, and no code path may.
// `PaymentProvider` is the seam a VNPay / PayOS sandbox adapter would implement later; `MockPaymentProvider` is the only
// implementation. Money state lives in the database (see supabase/migrations/*_payments.sql); the webhook Edge Function
// (supabase/functions/payment-webhook) verifies the signature with the same HMAC-SHA256 scheme as `signWebhookBody`.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./db/types";
import { bookingErrorFrom, type BookingError } from "./booking";
import { newId } from "./ids";

type Client = SupabaseClient<Database>;
type Fn = Database["public"]["Functions"];

export const PAYMENT_TYPES = ["deposit", "full"] as const;
export type PaymentType = (typeof PAYMENT_TYPES)[number];
export const PAYMENT_STATUSES = [
  "pending",
  "succeeded",
  "failed",
  "cancelled",
  "refunded",
] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];
/** Share of the booking price charged for a `deposit` payment (the DB applies the same rate). */
export const DEPOSIT_RATE = 0.3;
export const WEBHOOK_SIGNATURE_HEADER = "x-signature";
/** Events a provider can report; the sandbox page sends one per button. */
export const WEBHOOK_EVENT_TYPES = ["succeeded", "failed", "cancelled"] as const;
export type WebhookEventType = (typeof WEBHOOK_EVENT_TYPES)[number];

export const depositAmount = (priceVnd: number) => Math.round(priceVnd * DEPOSIT_RATE);
export const paymentAmount = (priceVnd: number, type: PaymentType) =>
  type === "full" ? priceVnd : depositAmount(priceVnd);

export interface CreatePaymentInput {
  paymentId: string;
  amountVnd: number;
  description: string;
  /** Origin of the web app that hosts the sandbox checkout, e.g. `http://localhost:3000`. */
  checkoutBaseUrl: string;
  /** Deep link the checkout returns to (mobile): allow-listed by `/pay/return`. Omit on web. */
  returnTo?: string;
}
export interface CreatePaymentResult {
  providerRef: string;
  checkoutUrl: string;
}
export interface WebhookEvent {
  eventId: string;
  providerRef: string;
  type: WebhookEventType;
}
export interface RefundInput {
  providerRef: string;
  amountVnd: number;
  reason: string;
}
export interface RefundResult {
  refundRef: string;
  amountVnd: number;
}

export interface PaymentProvider {
  readonly name: string;
  createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult>;
  /** The parsed event when `signature` matches the raw body, otherwise null (reject the request). */
  verifyWebhook(rawBody: string, signature: string | null): Promise<WebhookEvent | null>;
  refund(input: RefundInput): Promise<RefundResult>;
}

// ---------- HMAC-SHA256 (Web Crypto: Node 22, Deno, browsers) ----------

const hex = (buf: ArrayBuffer) =>
  Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");

/** Lower-case hex HMAC-SHA256 of `body` keyed with `secret`. */
export async function signWebhookBody(secret: string, body: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return hex(await crypto.subtle.sign("HMAC", key, enc.encode(body)));
}

/** Compares in time that does not depend on where the strings differ. */
export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export const mockProviderRef = (paymentId: string) => `mock_${paymentId}`;

export function checkoutUrl(baseUrl: string, paymentId: string, returnTo?: string): string {
  const q = new URLSearchParams({ payment: paymentId });
  if (returnTo) q.set("to", returnTo);
  return `${baseUrl.replace(/\/+$/, "")}/pay/checkout?${q.toString()}`;
}

export function parseWebhookBody(rawBody: string): WebhookEvent | null {
  let o: unknown;
  try {
    o = JSON.parse(rawBody);
  } catch {
    return null;
  }
  if (typeof o !== "object" || o === null) return null;
  const r = o as Record<string, unknown>;
  const type = WEBHOOK_EVENT_TYPES.find((t) => t === r.type);
  if (
    !type ||
    typeof r.event_id !== "string" ||
    typeof r.provider_ref !== "string" ||
    r.event_id.length < 8 ||
    r.event_id.length > 120
  ) {
    return null;
  }
  return { eventId: r.event_id, providerRef: r.provider_ref, type };
}

export const webhookBody = (e: WebhookEvent) =>
  JSON.stringify({ event_id: e.eventId, provider_ref: e.providerRef, type: e.type });

export class MockPaymentProvider implements PaymentProvider {
  readonly name = "mock";
  /** `secret` is only needed to verify or sign webhooks (server side); clients can build one without it for `createPayment`. */
  constructor(private readonly secret = "") {}

  async createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult> {
    return {
      providerRef: mockProviderRef(input.paymentId),
      checkoutUrl: checkoutUrl(input.checkoutBaseUrl, input.paymentId, input.returnTo),
    };
  }

  async verifyWebhook(rawBody: string, signature: string | null): Promise<WebhookEvent | null> {
    if (!signature || !this.secret) return null;
    const expected = await signWebhookBody(this.secret, rawBody);
    if (!safeEqual(expected, signature.toLowerCase())) return null;
    return parseWebhookBody(rawBody);
  }

  /** The mock refunds instantly; the database records it (`refund_payment_internal`). */
  async refund(input: RefundInput): Promise<RefundResult> {
    return { refundRef: `mockrf_${input.providerRef}`, amountVnd: input.amountVnd };
  }

  /** Builds a signed delivery the way the sandbox page does (server side, secret never reaches the browser). */
  async signEvent(event: WebhookEvent): Promise<{ body: string; signature: string }> {
    if (!this.secret) throw new Error("MockPaymentProvider: no secret configured");
    const body = webhookBody(event);
    return { body, signature: await signWebhookBody(this.secret, body) };
  }
}

// ---------- API (database RPCs) ----------

export type Payment = Database["public"]["Tables"]["payments"]["Row"];
export type CheckoutSummary = Fn["get_checkout"]["Returns"][number];
export type ReconciliationRow = Fn["reconciliation"]["Returns"][number];
export type ReconciliationSummaryRow = Fn["reconciliation_summary"]["Returns"][number];

export type PaymentResult<T> = { ok: true; value: T } | { ok: false; error: BookingError };

export interface StartedPayment {
  payment: Payment;
  checkoutUrl: string;
}

/**
 * Starts the sandbox payment of a held booking. `idempotencyKey` makes a retry (double click, flaky network) return the
 * same payment; the payment id is generated here so the provider reference is known before the row exists.
 */
export async function startOnlinePayment(
  client: Client,
  provider: PaymentProvider,
  o: {
    bookingId: string;
    type: PaymentType;
    checkoutBaseUrl: string;
    returnTo?: string;
    description?: string;
    idempotencyKey?: string;
  },
): Promise<PaymentResult<StartedPayment>> {
  const paymentId = newId();
  const { data, error } = await client.rpc("start_online_payment", {
    p_payment_id: paymentId,
    p_booking: o.bookingId,
    p_type: o.type,
    p_idempotency_key: o.idempotencyKey ?? newId(),
  });
  if (error || !data) return { ok: false, error: bookingErrorFrom(error) };
  // A retry returns the earlier payment, so build the URL from the row, not from the id generated above.
  const created = await provider.createPayment({
    paymentId: data.id,
    amountVnd: data.amount_vnd,
    description: o.description ?? `Booking ${o.bookingId}`,
    checkoutBaseUrl: o.checkoutBaseUrl,
    returnTo: o.returnTo,
  });
  return { ok: true, value: { payment: data, checkoutUrl: created.checkoutUrl } };
}

export async function fetchPayment(client: Client, id: string): Promise<Payment | null> {
  const { data } = await client.from("payments").select("*").eq("id", id).maybeSingle();
  return data;
}

export async function fetchCheckout(client: Client, id: string): Promise<CheckoutSummary | null> {
  const { data } = await client.rpc("get_checkout", { p_payment: id });
  return data?.[0] ?? null;
}

export async function ownerRefundPayment(
  client: Client,
  paymentId: string,
  amountVnd?: number,
): Promise<PaymentResult<null>> {
  const { error } = await client.rpc("owner_refund_payment", {
    p_payment: paymentId,
    p_amount: amountVnd as number,
  });
  return error ? { ok: false, error: bookingErrorFrom(error) } : { ok: true, value: null };
}

export async function fetchReconciliation(
  client: Client,
  o: { courtId: string | null; from: string; to: string },
): Promise<{ rows: ReconciliationRow[]; summary: ReconciliationSummaryRow[] }> {
  const args = { p_court: o.courtId as string, p_from: o.from, p_to: o.to };
  const [rows, summary] = await Promise.all([
    client.rpc("reconciliation", args),
    client.rpc("reconciliation_summary", args),
  ]);
  return { rows: rows.data ?? [], summary: summary.data ?? [] };
}

// ---------- reconciliation CSV ----------

const CSV_COLUMNS = [
  "created_at",
  "court",
  "unit",
  "starts_at",
  "player",
  "type",
  "status",
  "amount_vnd",
  "refund_amount_vnd",
  "net_vnd",
  "payment_id",
] as const;

/** One CSV field; a leading = + - @ is neutralised so spreadsheets do not run it as a formula. */
export function csvField(v: string | number | null | undefined): string {
  let s = v === null || v === undefined ? "" : String(v);
  if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** RFC 4180 CSV (CRLF) with a UTF-8 BOM so Excel reads Vietnamese correctly. */
export function reconciliationCsv(rows: ReconciliationRow[]): string {
  const lines = [CSV_COLUMNS.join(",")];
  for (const r of rows) {
    lines.push(
      [
        r.created_at,
        r.court_name,
        r.unit_name,
        r.starts_at,
        r.player_name,
        r.type,
        r.status,
        r.amount_vnd,
        r.refund_amount_vnd,
        r.net_vnd,
        r.payment_id,
      ]
        .map(csvField)
        .join(","),
    );
  }
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}

export function reconciliationTotals(
  rows: { status: string; amount_vnd: number; refund_amount_vnd: number; net_vnd: number }[],
) {
  return rows.reduce(
    (t, r) => ({
      count: t.count + 1,
      amount: t.amount + (r.status === "succeeded" || r.status === "refunded" ? r.amount_vnd : 0),
      refunded: t.refunded + r.refund_amount_vnd,
      net: t.net + r.net_vnd,
    }),
    { count: 0, amount: 0, refunded: 0, net: 0 },
  );
}
