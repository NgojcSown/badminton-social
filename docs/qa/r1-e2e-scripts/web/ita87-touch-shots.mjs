// ITA-87: before/after screenshots. Usage: BASE=http://127.0.0.1:3201 node ita87-touch-shots.mjs
import { chromium } from "../../../../apps/web/node_modules/@playwright/test/index.mjs";
const BASE = process.env.BASE ?? "http://127.0.0.1:3201";
const b = await chromium.launch();
for (const width of [375, 1280])
  for (const loc of ["vi", "en"]) {
    const c = await b.newContext({
      locale: loc === "vi" ? "vi-VN" : "en-US",
      viewport: { width, height: 800 },
    });
    await c.addCookies([{ name: "bsn_locale", value: loc, url: BASE }]);
    const p = await c.newPage();
    await p.goto(`${BASE}/sign-in`);
    await p.locator("input[type=email]").fill("player1@test.local");
    await p.locator("input[type=password]").fill("Password123!");
    await p.locator("form button[type=submit]").click();
    await p.waitForURL((u) => !u.pathname.startsWith("/sign-in"), { timeout: 20000 });
    // The profile language wins over the cookie, so switch through the header menu and verify.
    await p.goto(`${BASE}/feed`, { waitUntil: "networkidle" });
    if ((await p.locator("html").getAttribute("lang")) !== loc) {
      await p.getByTestId("user-menu").click();
      await p.getByTestId(`language-${loc}`).click();
      await p.waitForTimeout(1500);
      await p.reload({ waitUntil: "networkidle" });
    }
    if ((await p.locator("html").getAttribute("lang")) !== loc)
      throw new Error(`locale ${loc} not applied`);
    for (const r of ["feed", "partners", "clubs", "courts"]) {
      await p.goto(`${BASE}/${r}`, { waitUntil: "networkidle" });
      await p.screenshot({
        path: `docs/qa/evidence/ITA-87/${r}-${loc}-${width}.png`,
        fullPage: false,
      });
    }
    if (loc === "en") {
      await p.getByTestId("user-menu").click();
      await p.getByTestId("language-vi").click();
      await p.waitForTimeout(1500);
    }
    await c.close();
  }
await b.close();
