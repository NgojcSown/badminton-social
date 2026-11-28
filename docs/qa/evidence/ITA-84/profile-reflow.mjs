// ITA-84: /profile reflow + keyboard file picker. Usage: BASE=http://127.0.0.1:3284 node profile-reflow.mjs
import { chromium } from "../../../../apps/web/node_modules/@playwright/test/index.mjs";
const BASE = process.env.BASE ?? "http://127.0.0.1:3284";
const b = await chromium.launch({ channel: "chrome" });
let bad = 0;
for (const width of [375, 320]) for (const loc of ["vi", "en"]) {
  const c = await b.newContext({ locale: loc === "vi" ? "vi-VN" : "en-US", viewport: { width, height: 800 } });
  await c.addCookies([{ name: "bsn_locale", value: loc, url: BASE }]);
  const p = await c.newPage();
  await p.goto(`${BASE}/sign-in`);
  await p.locator("input[type=email]").fill("player1@test.local");
  await p.locator("input[type=password]").fill("Password123!");
  await p.locator("form button[type=submit]").click();
  await p.waitForURL((u) => !u.pathname.startsWith("/sign-in"), { timeout: 30000 });
  await p.goto(`${BASE}/profile`, { waitUntil: "networkidle" });
  const m = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
  const ok = m.sw <= m.iw; if (!ok) bad++;
  console.log(`${ok ? "PASS" : "FAIL"} ${width}px ${loc} scrollWidth=${m.sw} innerWidth=${m.iw}`);
  if (width === 375 && loc === "en") {
    await p.getByTestId("avatar-input").focus();
    const fc = p.waitForEvent("filechooser", { timeout: 3000 });
    await p.keyboard.press("Space");
    try { await fc; console.log("PASS keyboard Space opens picker"); } catch { bad++; console.log("FAIL picker"); }
  }
  await p.screenshot({ path: `../../docs/qa/evidence/ITA-84/profile-${loc}-${width}.png`, fullPage: true });
  await c.close();
}
await b.close();
console.log(bad ? `FAILURES: ${bad}` : "ALL PASS");
