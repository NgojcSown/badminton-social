// ITA-81: confirm dialog, member menu and admin courts list, vi/en at 1280 and 375.
// Usage: BASE=http://127.0.0.1:3202 CLUB=<club id with player2 as member> node confirm-dialog-shots.mjs
import { chromium } from "../../../../apps/web/node_modules/@playwright/test/index.mjs";
const BASE = process.env.BASE ?? "http://127.0.0.1:3202";
const CLUB = process.env.CLUB ?? "ea1fa04a-e69c-4403-9270-51ce41ac457c";
const OUT = "docs/qa/evidence/ITA-81";
const b = await chromium.launch();
async function session(email, loc, width) {
  const c = await b.newContext({ locale: loc === "vi" ? "vi-VN" : "en-US", viewport: { width: 1280, height: 1000 } });
  await c.addCookies([{ name: "bsn_locale", value: loc, url: BASE }]);
  const p = await c.newPage();
  await p.goto(`${BASE}/sign-in`);
  await p.locator("input[type=email]").fill(email);
  await p.locator("input[type=password]").fill("Password123!");
  await p.locator("form button[type=submit]").click();
  await p.waitForURL((u) => !u.pathname.startsWith("/sign-in"), { timeout: 30000 });
  // The signed-in profile locale wins over the cookie, so switch with the language selector.
  await p.getByRole("combobox", { name: /Language|Ngôn ngữ/ }).selectOption(loc);
  await p.waitForTimeout(800);
  await p.setViewportSize({ width, height: 1000 });
  return { c, p };
}
for (const width of [1280, 375]) for (const loc of ["vi", "en"]) {
  let { c, p } = await session("player1@test.local", loc, width);
  await p.goto(`${BASE}/clubs/${CLUB}`, { waitUntil: "networkidle" });
  await p.locator('[data-testid^="member-menu-"]').first().click();
  await p.screenshot({ path: `${OUT}/member-menu-${loc}-${width}.png` });
  await p.getByTestId("member-remove").click();
  await p.getByRole("alertdialog").waitFor();
  console.log("focus on Cancel:", await p.evaluate(() => document.activeElement?.getAttribute("data-testid")));
  await p.screenshot({ path: `${OUT}/dialog-remove-member-${loc}-${width}.png` });
  await c.close();
  ({ c, p } = await session("admin@test.local", loc, width));
  await p.goto(`${BASE}/admin/courts`, { waitUntil: "networkidle" });
  await p.screenshot({ path: `${OUT}/admin-courts-${loc}-${width}.png` });
  console.log("rows on page:", await p.getByTestId("admin-court-item").count());
  await p.locator('[data-testid^="toggle-"]', { hasText: /Gỡ về nháp|Move to draft/ }).first().click();
  await p.getByRole("alertdialog").waitFor();
  await p.screenshot({ path: `${OUT}/dialog-unpublish-${loc}-${width}.png` });
  await c.close();
}
await b.close();
