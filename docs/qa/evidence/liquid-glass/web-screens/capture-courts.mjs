// Courts map, court detail and booking screens. Usage (from apps/web): BASE=http://127.0.0.1:3200 OUT=<dir> node ../../docs/qa/evidence/liquid-glass/web-screens/capture-courts.mjs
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

const COURT = "b00c0000-0000-4000-8000-000000000001";
for (const locale of ["vi", "en"]) {
  for (const scheme of ["light", "dark"]) {
    for (const width of [1280, 375]) {
      const page = await open(locale, scheme, width, false);
      const tag = `${locale}-${width}${scheme === "dark" ? "-dark" : ""}`;
      await page.goto(`${BASE}/courts`);
      await page.waitForLoadState("networkidle");
      await page.getByTestId("view-map").click();
      await page.waitForTimeout(4000);
      await page.getByTestId("map-marker").first().click().catch(() => {});
      await page.waitForTimeout(600);
      await page.screenshot({ path: `${out}/courts-${tag}.png` });
      await shot(page, `/courts/${COURT}`, `court-${tag}`);
      await page.goto(`${BASE}/courts/${COURT}`);
      await page.waitForLoadState("networkidle");
      await page.getByTestId("date-strip").getByRole("button").nth(1).click();
      await page.waitForTimeout(800);
      await page.locator('[data-state="free"]').nth(3).click();
      await page.getByTestId("booking-summary").scrollIntoViewIfNeeded();
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${out}/booking-${tag}.png` });
      await page.context().close();
    }
  }
}
await browser.close();
