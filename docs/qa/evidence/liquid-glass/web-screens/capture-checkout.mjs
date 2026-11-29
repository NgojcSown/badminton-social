// Sandbox checkout (/pay/checkout) with its SANDBOX banner. Usage (from apps/web): BASE=http://127.0.0.1:3200 OUT=<dir> node <copy of this file in apps/web>
import { chromium } from "@playwright/test";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const out = process.env.OUT ?? dirname(fileURLToPath(import.meta.url));
const BASE = process.env.BASE ?? "http://127.0.0.1:3200";
const COURT = "b00c0000-0000-4000-8000-000000000001";
const day = new Date(Date.now() + 7 * 3600_000 + 25 * 86_400_000).toISOString().slice(0, 10);
const browser = await chromium.launch();
for (const [locale, scheme, width] of [
  ["en", "light", 1280],
  ["vi", "dark", 375],
]) {
  const c = await browser.newContext({
    locale,
    colorScheme: scheme,
    viewport: { width, height: width > 600 ? 800 : 812 },
  });
  await c.addCookies([{ name: "bsn_locale", value: locale, url: BASE }]);
  const page = await c.newPage();
  await page.goto(`${BASE}/sign-in`);
  await page.getByLabel(/email/i).fill("player1@test.local");
  await page.locator('input[type="password"]').fill("Password123!");
  await page.locator('button[type="submit"]').click();
  await page.waitForURL(/\/feed/);
  await c.addCookies([{ name: "bsn_locale", value: locale, url: BASE }]);
  await page.goto(`${BASE}/courts/${COURT}`);
  await page.getByTestId("booking-date").fill(day);
  const free = page.locator('[data-slot^="Sân 3|"][data-state="free"]');
  await free.first().waitFor();
  await free.first().click();
  await page.getByTestId("hold-slot").click();
  await page.getByTestId("booking-hold").waitFor();
  await page.getByTestId("pay-online").check();
  await page.getByTestId("pay-type-full").check();
  await page.getByTestId("confirm-booking").click();
  await page.waitForURL(/\/pay\/checkout\?payment=/);
  await page.getByTestId("sandbox-banner").waitFor();
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${out}/checkout-${locale}-${width}${scheme === "dark" ? "-dark" : ""}.png` });
  await page.getByTestId("pay-cancel").click().catch(() => {});
  await c.close();
}
await browser.close();
