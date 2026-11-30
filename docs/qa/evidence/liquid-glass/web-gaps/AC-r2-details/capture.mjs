// Usage (repo root): BASE=http://127.0.0.1:3200 node docs/qa/evidence/liquid-glass/web-gaps/AC-r2-details/capture.mjs
import { createRequire } from "node:module";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
const { chromium } = createRequire(new URL("../../../../../../apps/web/package.json", import.meta.url))("@playwright/test");
const out = dirname(fileURLToPath(import.meta.url));
const BASE = process.env.BASE ?? "http://127.0.0.1:3200";
const COURT = "b00c0000-0000-4000-8000-000000000001";
const browser = await chromium.launch();
for (const locale of ["vi", "en"])
  for (const scheme of ["light", "dark"])
    for (const width of [1280, 375]) {
      const c = await browser.newContext({
        locale: locale === "vi" ? "vi-VN" : "en-US",
        colorScheme: scheme,
        viewport: { width, height: width > 600 ? 800 : 812 },
      });
      const page = await c.newPage();
      await page.goto(`${BASE}/sign-in`);
      await page.waitForLoadState("networkidle");
      await page.getByLabel(/email/i).fill("player1@test.local");
      await page.locator('input[type="password"]').fill("Password123!");
      await page.locator('button[type="submit"]').click();
      await page.waitForURL(/\/feed/, { timeout: 20000 });
      await c.addCookies([{ name: "bsn_locale", value: locale, url: BASE }]);
      const tag = `${locale}-${scheme}-${width}`;
      const shot = async (name, path, fn) => {
        await page.goto(`${BASE}${path}`);
        await page.waitForLoadState("networkidle");
        await page.waitForTimeout(600);
        if (fn) await fn();
        await page.screenshot({ path: `${out}/${name}-${tag}.png`, fullPage: false });
      };
      await shot("feed", "/feed");
      await shot("messages", "/messages");
      await shot("messages-search", "/messages", async () => {
        await page.getByTestId("conversation-search").fill("a");
      });
      await shot("notifications", "/notifications");
      await shot("profile", "/profile", () => page.mouse.wheel(0, 500));
      await shot("tournaments", "/tournaments");
      await shot("menu", "/feed", async () => {
        await page.getByTestId("user-menu").click();
        await page.getByTestId("user-email").waitFor();
      });
      if (width > 600)
        await shot("court-sticky", `/courts/${COURT}`, async () => {
          await page.locator("#reviews-heading").scrollIntoViewIfNeeded();
          await page.mouse.wheel(0, 500);
          await page.waitForTimeout(300);
        });
      await c.close();
    }
await browser.close();
