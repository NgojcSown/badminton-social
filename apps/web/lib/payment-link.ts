import { isLocalHost } from "./mobile-link";

const STATUSES = ["pending", "succeeded", "failed", "cancelled", "refunded"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** True when `to` is a deep link the payment return bridge may forward to (same allow-list idea as `mobileDeepLink`). */
export function isAllowedReturnTo(to: string | null | undefined): boolean {
  if (!to) return false;
  let url: URL;
  try {
    url = new URL(to);
  } catch {
    return false;
  }
  if (url.search || url.hash || url.username || url.password) return false;
  const okApp =
    url.protocol === "badminton-social:" && url.host === "pay" && url.pathname === "/result";
  const okExpo =
    url.protocol === "exp:" && isLocalHost(url.hostname) && url.pathname === "/--/pay/result";
  return okApp || okExpo;
}

/**
 * Deep link `/pay/return` forwards to, or null when the target is not allowed.
 * Allow-list: `badminton-social://pay/result` and `exp://<local host>:<port>/--/pay/result` (Expo Go).
 * The app gets `?payment=<id>&status=<status>`; it should re-read the payment from the database rather than trust `status`.
 */
export function paymentDeepLink(
  to: string | null | undefined,
  paymentId: string,
  status: string,
): string | null {
  if (!isAllowedReturnTo(to) || !UUID.test(paymentId) || !STATUSES.includes(status)) return null;
  const url = new URL(to!);
  const q = new URLSearchParams({ payment: paymentId, status });
  return `${url.protocol}//${url.host}${url.pathname}?${q.toString()}`;
}
