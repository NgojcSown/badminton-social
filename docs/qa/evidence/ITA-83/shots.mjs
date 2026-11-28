// Usage: node shots.mjs <baseUrl> <outDir>. Run from apps/web (needs @playwright/test).
import { chromium } from "@playwright/test";
const [base, out] = process.argv.slice(2);
const b = await chromium.launch();
for (const scheme of ["light", "dark"]) {
  const c = await b.newContext({
    viewport: { width: 1280, height: 800 },
    locale: "vi-VN",
    colorScheme: scheme,
  });
  await c.addCookies([{ name: "bsn_locale", value: "vi", url: base }]);
  const p = await c.newPage();
  await p.goto(base + "/sign-in");
  await p.waitForLoadState("networkidle");
  await p.getByTestId("email").fill("player1@test.local");
  await p.getByTestId("password").fill("Password123!");
  await p.getByTestId("submit").click({ force: true });
  await p.waitForURL(/\/feed$/);
  await p.waitForLoadState("networkidle");
  await p.screenshot({ path: `${out}/feed-vi-1280-${scheme}-after.png` });
  await p.goto(base + "/partners");
  await p.waitForLoadState("networkidle");
  await p.screenshot({ path: `${out}/partners-vi-1280-${scheme}-after.png` });
  await p.goto(base + "/messages");
  await p.waitForLoadState("networkidle");
  await p.locator("a[href^='/messages/']").first().click();
  await p.waitForURL(/\/messages\/.+/);
  await p.waitForLoadState("networkidle");
  await p.screenshot({ path: `${out}/chat-vi-1280-${scheme}-after.png` });
  await c.close();
}
await b.close();
