import { expect, test } from "@playwright/test";
import { SEED_PASSWORD, open, signInAndWait } from "./helpers";

test("leaderboards are non-empty for HN and HCM, filter by discipline and level, profile shows rating", async ({
  browser,
}) => {
  const ctx = await browser.newContext({ locale: "en-US" });
  const page = await ctx.newPage();
  await signInAndWait(page, "player1@test.local", SEED_PASSWORD);
  await open(page, "/rankings");
  const rows = page.getByTestId("leaderboard-row");
  await expect(rows.first()).toBeVisible();
  await page.getByTestId("rankings-city").selectOption("01");
  await expect.poll(() => rows.count()).toBeGreaterThanOrEqual(15);
  await page.getByTestId("rankings-city").selectOption("79");
  await expect.poll(() => rows.count()).toBeGreaterThanOrEqual(15);
  await page.getByTestId("rankings-discipline").selectOption("doubles");
  await expect.poll(() => rows.count()).toBeGreaterThanOrEqual(15);
  const all = await rows.count();
  await page.getByTestId("rankings-level").selectOption("advanced");
  await expect.poll(() => rows.count()).toBeLessThan(all);

  // Profile of a ranked player: rating, rank in city and recent matches.
  await page.getByTestId("rankings-level").selectOption("all");
  await expect.poll(() => rows.count()).toBe(all);
  await rows.first().getByRole("link").click();
  await expect(page.getByTestId("rating-section")).toBeVisible();
  await expect(page.getByTestId("city-rank").first()).toContainText(/\d+\/\d+/);
  await expect(page.getByTestId("recent-matches").locator("li").first()).toBeVisible();
});
