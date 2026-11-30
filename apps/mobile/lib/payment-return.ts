// Type-only import: the unit tests run under plain Node, which cannot load the core barrel.
import type { PaymentStatus } from "@bsn/core";

const STATUSES: readonly PaymentStatus[] = [
  "pending",
  "succeeded",
  "failed",
  "cancelled",
  "refunded",
];

/** Path the sandbox checkout returns to; `/pay/return` on the web app allow-lists exactly this (`/--/pay/result` in Expo Go). */
export const PAY_RESULT_PATH = "/pay/result";

/** Port of the web app that hosts the sandbox checkout when `EXPO_PUBLIC_WEB_URL` is not set (README: run `pnpm dev`). */
export const DEFAULT_WEB_PORT = 3000;

const isStatus = (s: unknown): s is PaymentStatus =>
  typeof s === "string" && (STATUSES as readonly string[]).includes(s);

/**
 * Origin of the web app. `EXPO_PUBLIC_WEB_URL` wins; otherwise the host Metro is served from (the simulator's
 * loopback, or the computer's LAN IP for a phone on the same Wi-Fi) on the default web port.
 */
export function webBaseUrl(
  explicit: string | undefined,
  hostUri: string | null | undefined,
): string {
  const url = explicit?.trim();
  if (url) return url.replace(/\/+$/, "");
  const host = hostUri?.split("/")[0]?.replace(/:\d+$/, "").trim();
  return `http://${host || "127.0.0.1"}:${DEFAULT_WEB_PORT}`;
}

export interface PaymentReturn {
  paymentId: string;
  /** What the link says. Only a hint: the app re-reads the payment from the database. */
  status: PaymentStatus | null;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Reads `?payment=<id>&status=<status>` from the return deep link; null when it is not a payment return. */
export function parsePaymentReturn(url: string | null | undefined): PaymentReturn | null {
  if (!url) return null;
  const q = url.split("#")[0]!.split("?")[1];
  if (!q) return null;
  const params = new Map<string, string>();
  for (const pair of q.split("&")) {
    const [k, v = ""] = pair.split("=");
    try {
      params.set(decodeURIComponent(k!), decodeURIComponent(v.replace(/\+/g, " ")));
    } catch {
      return null;
    }
  }
  const paymentId = params.get("payment") ?? "";
  if (!UUID.test(paymentId)) return null;
  const status = params.get("status");
  return { paymentId, status: isStatus(status) ? status : null };
}

export type PaymentOutcome = PaymentStatus | "unknown";

/**
 * The database row is the truth. Without a row (read failed, or RLS hides someone else's or a nonexistent payment) the
 * outcome is "unknown" whatever the link says: the link's status is never proof of payment.
 */
export function resolvePaymentOutcome(
  row: { status: string } | null | undefined,
  _hint?: PaymentStatus | null,
): PaymentOutcome {
  if (row) return isStatus(row.status) ? row.status : "unknown";
  return "unknown";
}

/** `booking` namespace key of the message shown for an outcome (strings from ITA-37). */
export function outcomeMessageKey(outcome: PaymentOutcome): string {
  switch (outcome) {
    case "succeeded":
      return "pay.resultSucceeded";
    case "failed":
      return "pay.resultFailed";
    case "cancelled":
      return "pay.resultCancelled";
    case "refunded":
      return "pay.resultRefunded";
    default:
      return "pay.resultPending";
  }
}

/** The held slot is gone (released by the server) for these outcomes; keep the hold UI only while undecided. */
export const isFinalOutcome = (o: PaymentOutcome) => o !== "pending" && o !== "unknown";
export const slotReleased = (o: PaymentOutcome) => o === "failed" || o === "cancelled";

/** Refund info per booking for My bookings: the latest refunded payment wins. */
export function refundsByBooking(
  rows: {
    booking_id: string;
    status: string;
    refund_amount_vnd: number;
    refunded_at: string | null;
  }[],
): Map<string, number> {
  const latest = new Map<string, { at: string; amount: number }>();
  for (const r of rows) {
    if (r.status !== "refunded" || r.refund_amount_vnd <= 0) continue;
    const at = r.refunded_at ?? "";
    const cur = latest.get(r.booking_id);
    if (!cur || at > cur.at) latest.set(r.booking_id, { at, amount: r.refund_amount_vnd });
  }
  return new Map([...latest].map(([id, v]) => [id, v.amount]));
}
