import { expect, test } from "@playwright/test";
import { SEED_PASSWORD, open, openUserMenu, signInAndWait } from "./helpers";

/** ITA-440: round 2 detail fixes on the web (messages search and column, sticky price card, avatar menu, feed cap). */
const COURT = "b00c0000-0000-4000-8000-000000000001";

test("messages: column matches the bar and the search filters by name and last message", async ({
  browser,
}) => {
  const ctx = await browser.newContext({ locale: "vi-VN", viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await signInAndWait(page, "player1@test.local", SEED_PASSWORD);
  await open(page, "/messages");

  const rows = page.getByTestId("conversation-item");
  await expect(rows.first()).toBeVisible();
  const total = await rows.count();
  const shell = (await page.getByTestId("messages-shell").boundingBox())!;
  const bar = (await page.getByRole("banner").locator("> div").boundingBox())!;
  // Same 1024 px column as the bar (R2-1).
  expect(Math.round(shell.width)).toBe(Math.round(bar.width));
  expect(Math.round(shell.x)).toBe(Math.round(bar.x));

  const search = page.getByTestId("conversation-search");
  const firstName = (await rows.first().locator("span.truncate").first().innerText()).trim();
  await search.fill(firstName.toUpperCase());
  await expect(rows.first()).toContainText(firstName);
  expect(await rows.count()).toBeLessThanOrEqual(total);

  await search.fill("zzz-no-such-conversation-zzz");
  await expect(rows).toHaveCount(0);
  await expect(page.getByTestId("conversation-no-matches")).toBeVisible();

  await search.fill("");
  await expect(rows).toHaveCount(total);
  await ctx.close();
});

test("court detail: the price card stays pinned under the header while the page scrolls", async ({
  browser,
}) => {
  const ctx = await browser.newContext({ locale: "vi-VN", viewport: { width: 1280, height: 700 } });
  const page = await ctx.newPage();
  await signInAndWait(page, "player2@test.local", SEED_PASSWORD);
  await open(page, `/courts/${COURT}`);
  const card = page.getByTestId("price-card");
  await expect(card).toBeVisible();
  await page.locator("#reviews-heading").scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 600);
  await expect.poll(async () => Math.round((await card.boundingBox())!.y)).toBe(96);
  await ctx.close();
});

test("avatar menu: email under the name, Display group, 10 px below the bar at 375", async ({
  browser,
}) => {
  const ctx = await browser.newContext({ locale: "vi-VN", viewport: { width: 375, height: 800 } });
  const page = await ctx.newPage();
  await signInAndWait(page, "player1@test.local", SEED_PASSWORD);
  await openUserMenu(page);
  await expect(page.getByTestId("user-email")).toHaveText("player1@test.local");
  const label = page.getByTestId("menu-group-label");
  await expect(label).toHaveCount(1);
  // The Display group holds language and Reduce transparency; Sign out sits below its own divider.
  const list = page.getByRole("menu");
  const labelBox = (await label.boundingBox())!;
  const langBox = (await page.getByTestId("language-vi").boundingBox())!;
  const signOutBox = (await page.getByTestId("sign-out").boundingBox())!;
  const bookingsBox = (await page.getByTestId("menu-bookings").boundingBox())!;
  expect(labelBox.y).toBeGreaterThan(bookingsBox.y + bookingsBox.height);
  expect(langBox.y).toBeGreaterThan(labelBox.y);
  expect(signOutBox.y).toBeGreaterThan(langBox.y);
  const bar = (await page.getByRole("banner").locator("> div").boundingBox())!;
  const menu = (await list.boundingBox())!;
  expect(Math.round(menu.y - (bar.y + bar.height))).toBe(10);
  await ctx.close();
});

test("feed column is capped near 720 px on wide screens; broken photos show a tile", async ({
  browser,
}) => {
  const ctx = await browser.newContext({ locale: "vi-VN", viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await page.route("**/storage/v1/object/public/post-images/**", (r) => r.fulfill({ status: 404 }));
  await signInAndWait(page, "player1@test.local", SEED_PASSWORD);
  await open(page, "/feed");
  const list = page.getByTestId("feed-list");
  await expect(list).toBeVisible();
  expect((await list.boundingBox())!.width).toBeLessThanOrEqual(720);
  await expect(page.getByTestId("post-image-fallback").first()).toBeVisible();
  await ctx.close();
});
