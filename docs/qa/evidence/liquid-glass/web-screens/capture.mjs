// Needs 2 unread notifications for player1 (see README). Usage (from apps/web, OUT=<dir> because imports resolve there): BASE=http://127.0.0.1:3200 node ../../docs/qa/evidence/liquid-glass/web-screens/capture.mjs
import { chromium } from "@playwright/test";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const out = process.env.OUT ?? dirname(fileURLToPath(import.meta.url));
const BASE = process.env.BASE ?? "http://127.0.0.1:3200";
const browser = await chromium.launch();

async function open(locale, scheme, width, reduce) {
  const c = await browser.newContext({
    locale,
    colorScheme: scheme,
    viewport: { width, height: width > 600 ? 800 : 812 },
  });
  // The app reads the locale from this cookie first; the browser locale alone is not enough.
  await c.addCookies([{ name: "bsn_locale", value: locale, url: BASE }]);
  const page = await c.newPage();
  await page.goto(`${BASE}/sign-in`);
  await page.waitForLoadState("networkidle");
  await page.getByLabel(/email/i).fill("player1@test.local");
  await page.locator('input[type="password"]').fill("Password123!");
  await page.locator('button[type="submit"]').click();
  await page.waitForURL(/\/feed/);
  // Sign-in applies profiles.locale (vi) to the cookie; set it again after.
  await c.addCookies([{ name: "bsn_locale", value: locale, url: BASE }]);
  if (reduce) await page.evaluate(() => localStorage.setItem("bsn_reduce_transparency", "1"));
  return page;
}

async function shot(page, route, name) {
  await page.goto(`${BASE}${route}`);
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${out}/${name}.png` });
}

for (const locale of ["vi", "en"]) {
  for (const scheme of ["light", "dark"]) {
    for (const width of [1280, 375]) {
      const page = await open(locale, scheme, width, false);
      const tag = `${locale}-${width}${scheme === "dark" ? "-dark" : ""}`;
      await shot(page, "/feed", `feed-${tag}`);
      await shot(page, "/notifications", `notifications-${tag}`);
      await shot(page, "/messages", `messages-${tag}`);
      const first = page.getByTestId("conversation-item").first();
      if (await first.count()) {
        await first.click();
        await page.waitForLoadState("networkidle");
        await page.waitForTimeout(500);
        await page.screenshot({ path: `${out}/chat-${tag}.png` });
      }
      await page.context().close();
    }
  }
  for (const width of [1280, 375]) {
    const page = await open(locale, "light", width, true);
    await shot(page, "/feed", `feed-${locale}-${width}-reduced`);
    await page.context().close();
  }
}
await browser.close();
// Seed note: mark two of player1's notifications unread first (update notifications set read_at = null where id in (...)),
// then mark them read again afterwards.
