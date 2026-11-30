// Usage (repo root): BASE=http://localhost:3300 node docs/req/05-design/liquid-glass/review/C-web-screens/capture.mjs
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
async function open(locale, scheme, width, reduce) {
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
      await page.waitForTimeout(5000);
    }
  }
  await c.addCookies([{ name: "bsn_locale", value: locale, url: BASE }]);
  if (reduce) await page.evaluate(() => localStorage.setItem("bsn_reduce_transparency", "1"));
  return page;
}
const probe = () => {
  const rows = [];
  for (const el of document.querySelectorAll("*")) {
    const s = getComputedStyle(el);
    const bf = s.backdropFilter !== "none" ? s.backdropFilter : "";
    if (bf) {
      const r = el.getBoundingClientRect();
      rows.push({
        tag: el.tagName,
        cls: String(el.className).slice(0, 60),
        bf,
        bg: s.backgroundColor,
        visible: r.width > 0 && r.height > 0,
      });
    }
  }
  return {
    blur: rows.filter((r) => r.visible),
    overflowX: document.documentElement.scrollWidth > innerWidth,
  };
};
async function clipOf(page) {
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  const w = await page.evaluate(() => innerWidth);
  return { x: 0, y: 0, width: w, height: Math.min(h, w > 600 ? 1300 : 1500) };
}
const only = process.env.ONLY;
for (const locale of ["vi", "en"])
  for (const scheme of ["light", "dark"])
    for (const width of [1280, 375])
      for (const reduce of [false, true]) {
        if (reduce && (scheme === "dark" || width === 375)) continue;
        const sfx = `${locale}-${width}${scheme === "dark" ? "-dark" : ""}${reduce ? "-rt" : ""}`;
        const page = await open(locale, scheme, width, reduce);
        const shots = {};
        const go = async (name, url) => {
          if (reduce && name !== "feed") return;
          if (only && !name.startsWith(only)) return;
          await page.goto(`${BASE}${url}`);
          await page.waitForLoadState("networkidle");
          await page.waitForTimeout(600);
          await page.screenshot({
            path: `${out}/${name}-${sfx}.png`,
            fullPage: true,
            clip: await clipOf(page),
          });
          report[`${name}-${sfx}`] = await page.evaluate(probe);
        };
        await go("feed", "/feed");
        await go("notifications", "/notifications");
        await go("messages", "/messages");
        await go("profile", "/profile");
        await go("tournaments", "/tournaments");
        await go("courts", "/courts");
        if (!reduce) {
          await page.goto(`${BASE}/courts`);
          await page.waitForLoadState("networkidle");
          const href = await page
            .locator('a[href^="/courts/"]:not([href="/courts/suggest"])')
            .first()
            .getAttribute("href")
            .catch(() => null);
          if (href) {
            await go("court", href);
            // booking: pick first enabled slot
            const slot = page
              .locator('button:not([disabled])[data-slot], [data-testid^="slot"]')
              .first();
            if (await slot.count()) {
              await slot.click().catch(() => {});
              await page.waitForTimeout(400);
            }
            await page.screenshot({
              path: `${out}/booking-${sfx}.png`,
              fullPage: true,
              clip: await clipOf(page),
            });
            report[`booking-${sfx}`] = await page.evaluate(probe);
          }
        }
        await page.context().close();
      }
fs.writeFileSync(
  `${out}/measurements${only ? "-" + only : ""}.json`,
  JSON.stringify(report, null, 1),
);
await browser.close();
