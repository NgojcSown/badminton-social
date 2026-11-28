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
    for (const r of ["feed", "partners", "clubs", "courts"]) {
      await p.goto(`${BASE}/${r}`, { waitUntil: "networkidle" });
      await p.screenshot({
        path: `docs/qa/evidence/ITA-87/${r}-${loc}-${width}.png`,
        fullPage: false,
      });
    }
    await c.close();
  }
await b.close();
