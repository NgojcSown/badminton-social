// Bookable court (sticky bar + booking panel with a held slot) and courts map view. Same usage as capture.mjs.
import { createRequire } from "node:module";
import { dirname } from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
const { chromium } = createRequire(
  new URL("../../../../../../apps/web/package.json", import.meta.url),
)("@playwright/test");
const out = dirname(fileURLToPath(import.meta.url)) + "/round2";
const BASE = process.env.BASE ?? "http://localhost:3300";
const browser = await chromium.launch();
const report = {};
const blur = () =>
  [...document.querySelectorAll("*")]
    .filter(
      (e) => getComputedStyle(e).backdropFilter !== "none" && e.getBoundingClientRect().width > 0,
    )
    .map((e) => `${e.tagName}.${String(e.className).slice(0, 40)}`);
for (const locale of ["vi", "en"])
  for (const scheme of ["light", "dark"])
    for (const width of [1280, 375]) {
      const sfx = `${locale}-${width}${scheme === "dark" ? "-dark" : ""}`;
      const c = await browser.newContext({
        locale,
        colorScheme: scheme,
        viewport: { width, height: width > 600 ? 900 : 812 },
      });
      const page = await c.newPage();
      for (let a = 0; a < 4; a++) {
        await page.goto(`${BASE}/sign-in`);
        await page.waitForLoadState("networkidle");
        await page.getByLabel(/email/i).fill("player1@test.local");
        await page.locator('input[type="password"]').fill("Password123!");
        try {
          await page.locator('button[type="submit"]').click({ timeout: 8000 });
          await page.waitForURL(/\/feed/, { timeout: 15000 });
          break;
        } catch {
          await page.waitForTimeout(4000);
        }
      }
      await c.addCookies([{ name: "bsn_locale", value: locale, url: BASE }]);
      // map view
      await page.goto(`${BASE}/courts`);
      await page.waitForLoadState("networkidle");
      await page.getByRole("button", { name: /Bản đồ|Map/ }).click();
      await page.waitForTimeout(3000);
      await page.screenshot({ path: `${out}/courts-map-${sfx}.png` });
      report[`map-${sfx}`] = await page.evaluate(blur);
      // bookable court
      const hrefs = await page.evaluate(() => []);
      await page.goto(`${BASE}/courts`);
      await page.waitForLoadState("networkidle");
      const links = await page
        .locator('a[href^="/courts/"]:not([href="/courts/suggest"])')
        .evaluateAll((a) => a.map((x) => x.getAttribute("href")));
      let found = null;
      for (const h of links.slice(0, 40)) {
        await page.goto(`${BASE}${h}`);
        await page.waitForLoadState("networkidle");
        if (await page.locator('[data-testid="booking-bar"]').count()) {
          found = h;
          break;
        }
      }
      report[`court-${sfx}`] = found;
      if (found) {
        await page.waitForTimeout(500);
        await page.screenshot({ path: `${out}/court-bookable-${sfx}.png` }); // viewport: shows sticky bar
        const panel = page.locator('[data-testid="booking-panel"]');
        await panel.scrollIntoViewIfNeeded();
        const slot = page.locator('[data-testid="slot"]:not([disabled])').first();
        if (await slot.count()) {
          await slot.click().catch(() => {});
          await page.waitForTimeout(800);
        }
        await panel.screenshot({ path: `${out}/booking-panel-${sfx}.png` });
        await page.screenshot({ path: `${out}/booking-view-${sfx}.png` });
        report[`booking-${sfx}`] = await page.evaluate(blur);
      }
      await c.close();
    }
fs.writeFileSync(`${out}/measurements2.json`, JSON.stringify(report, null, 1));
await browser.close();
