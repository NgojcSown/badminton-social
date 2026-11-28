import { NextResponse, type NextRequest } from "next/server";
import { mobileDeepLink } from "../../../lib/mobile-link";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * Bridge for the mobile confirmation / reset emails. Mail clients and Go's email template
 * sanitiser only accept http(s) links, so the mail links here and this page forwards to the app deep link.
 */
export function GET(request: NextRequest) {
  const p = request.nextUrl.searchParams;
  const link = mobileDeepLink(p.get("redirect"), p.get("token_hash"), p.get("type"));
  if (!link) return new NextResponse("Invalid link / Liên kết không hợp lệ", { status: 400 });
  const href = esc(link);
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Badminton Social</title><meta http-equiv="refresh" content="0;url=${href}"></head><body style="font-family:sans-serif;text-align:center;padding:3rem 1rem"><h2>Mở ứng dụng / Open the app</h2><p><a id="open" href="${href}" style="display:inline-block;padding:.8rem 1.5rem;background:#16a34a;color:#fff;border-radius:.5rem;text-decoration:none">Mở Badminton Social / Open Badminton Social</a></p><script>location.href=document.getElementById("open").href</script></body></html>`;
  return new NextResponse(html, {
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
  });
}
