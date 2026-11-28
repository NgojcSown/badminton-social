// Captures the sandbox checkout (vi/en, 375/1280) and the owner reconciliation tab.
// Usage (web on :3200, seeded DB, a pending payment id in PAYMENT): node capture.mjs <paymentId> <courtId>
import { chromium } from "../../../../apps/web/node_modules/@playwright/test/index.mjs";

const [payment, court] = process.argv.slice(2);
const base = "http://127.0.0.1:3200";
const browser = await chromium.launch();
for (const lang of ["vi", "en"]) {
  for (const width of [375, 1280]) {
    const ctx = await browser.newContext({ viewport: { width, height: 800 }, locale: lang === "vi" ? "vi-VN" : "en-US" });
    await ctx.addCookies([{ name: "bsn_locale", value: lang, url: base }]);
    const page = await ctx.newPage();
    await page.goto(`${base}/pay/checkout?payment=${payment}`);
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: `checkout-${lang}-${width}.png`, fullPage: true });
    if (lang === "vi") {
      await page.goto(`${base}/sign-in`);
      await page.getByTestId("email").fill("owner@test.local");
      await page.getByTestId("password").fill("Password123!");
      await page.getByTestId("submit").click({ force: true });
      await page.waitForURL(/feed/);
      await page.goto(`${base}/owner/${court}`);
      await page.waitForLoadState("networkidle");
      await page.getByTestId("tab-payments").click();
      await page.getByTestId("recon-rows").waitFor();
      await page.screenshot({ path: `reconciliation-vi-${width}.png`, fullPage: true });
    }
    await ctx.close();
  }
}
await browser.close();
