import { expect, test } from "@playwright/test";
import { SEED_PASSWORD, open, signInAndWait } from "./helpers";

// LG-3 (ITA-190): WCAG 1.4.10 reflow. At 320 px these player pages must not scroll sideways, in vi
// and en, at normal text size and with the root font size at 200 % (the largest text size / zoom).
// Each route renders the element that used to overflow: the court search field, the VietQR box
// and the rating chart. LG-9 (ITA-221): the rankings filters and leaderboard, wider in English.
const ROUTES = [
  { path: "/courts", ready: "court-search" },
  { path: "/bookings", ready: "vietqr-card" },
  { path: "/players/22222222-2222-4222-8222-222222222222", ready: "rating-chart" },
  { path: "/rankings", ready: "rankings-level" },
];

for (const locale of ["vi", "en"] as const) {
  test(`player pages reflow at 320 px without horizontal scroll (${locale})`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await signInAndWait(page, "player1@test.local", SEED_PASSWORD);
    await page
      .context()
      .addCookies([{ name: "bsn_locale", value: locale, url: new URL(page.url()).origin }]);
    const scrollWidth = () => page.evaluate(() => document.documentElement.scrollWidth);
    for (const { path, ready } of ROUTES) {
      await open(page, path);
      await expect(page.getByTestId(ready).first()).toBeVisible();
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      expect(await scrollWidth(), `${path} at 100 %`).toBeLessThanOrEqual(320);
      await page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
      expect(await scrollWidth(), `${path} at 200 %`).toBeLessThanOrEqual(320);
    }
  });
}
