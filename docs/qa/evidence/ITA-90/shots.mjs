// Usage: node shots.mjs <baseUrl> <outDir>. Run from apps/web. Screenshots seeded session pages in vi and en.
import { chromium } from "@playwright/test";
const [base, out] = process.argv.slice(2);
const b = await chromium.launch();
for (const lang of ["vi", "en"]) {
  const c = await b.newContext({ viewport: { width: 1280, height: 800 }, locale: lang === "vi" ? "vi-VN" : "en-US" });
  await c.addCookies([{ name: "bsn_locale", value: lang, url: base }]);
  const p = await c.newPage();
  await p.goto(base + "/sign-in");
  await p.waitForLoadState("networkidle");
  await p.getByTestId("email").fill("player1@test.local");
  await p.getByTestId("password").fill("Password123!");
  await p.getByTestId("submit").click({ force: true });
  await p.waitForURL(/\/feed$/);
  await p.goto(base + "/sessions/a5e55100-0000-4000-8000-000000000001");
  await p.waitForLoadState("networkidle");
  await p.screenshot({ path: `${out}/session-${lang}-1280.png` });
  await p.goto(base + "/sessions/a5e55100-0000-4000-8000-000000000015");
  await p.waitForLoadState("networkidle");
  await p.screenshot({ path: `${out}/session-ladder-${lang}-1280.png` });
  await c.close();
}
await b.close();
