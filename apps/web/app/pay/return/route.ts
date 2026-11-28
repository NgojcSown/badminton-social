import { NextResponse, type NextRequest } from "next/server";
import { fetchCheckout } from "@bsn/core";
import { paymentDeepLink } from "../../../lib/payment-link";
import { getServerClient } from "../../../lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * Where the sandbox checkout ends. Contract (also used by mobile, ITA-62):
 *   GET /pay/return?payment=<payment id>[&to=<allow-listed deep link>]
 * - `to` = `badminton-social://pay/result` or `exp://<local host>:<port>/--/pay/result`: an HTML bridge forwards to
 *   `<to>?payment=<id>&status=<status>` (http(s) pages cannot redirect to custom schemes reliably, same as /auth/mobile).
 * - no `to` (web): redirect to /bookings?payment=<id>&status=<status>.
 * Any other `to` is rejected. The status is read from the database, not from the query.
 */
export async function GET(request: NextRequest) {
  const p = request.nextUrl.searchParams;
  const payment = p.get("payment") ?? "";
  const to = p.get("to");
  if (!UUID.test(payment))
    return new NextResponse("Invalid link / Liên kết không hợp lệ", { status: 400 });
  const checkout = await fetchCheckout(await getServerClient(), payment);
  if (!checkout) return new NextResponse("Not found", { status: 404 });

  if (to === null || to === "") {
    // Relative redirect keeps the browser's origin (127.0.0.1 vs localhost) and with it the session cookie.
    const q = new URLSearchParams({ payment, status: checkout.status });
    return new NextResponse(null, {
      status: 303,
      headers: { location: `/bookings?${q.toString()}` },
    });
  }
  const link = paymentDeepLink(to, payment, checkout.status);
  if (!link) return new NextResponse("Invalid link / Liên kết không hợp lệ", { status: 400 });
  const href = esc(link);
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Badminton Social</title><meta http-equiv="refresh" content="0;url=${href}"></head><body style="font-family:sans-serif;text-align:center;padding:3rem 1rem"><h2>Mở ứng dụng / Open the app</h2><p><a id="open" href="${href}" style="display:inline-block;padding:.8rem 1.5rem;background:#16a34a;color:#fff;border-radius:.5rem;text-decoration:none">Mở Badminton Social / Open Badminton Social</a></p><script>location.href=document.getElementById("open").href</script></body></html>`;
  return new NextResponse(html, {
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
  });
}
