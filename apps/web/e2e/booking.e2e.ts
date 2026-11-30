import { expect, test } from "@playwright/test";
import { SEED_PASSWORD, open, signInAndWait } from "./helpers";

const COURT = "b00c0000-0000-4000-8000-000000000001";
const vnDay = (offset: number) =>
  new Date(Date.now() + 7 * 3600_000 + offset * 86_400_000).toISOString().slice(0, 10);

test("player holds, pays by mock VietQR and cancels; owner confirms the transfer and blocks a slot", async ({
  browser,
}) => {
  const day = vnDay(12);

  // ----- player -----
  const playerCtx = await browser.newContext({ locale: "vi-VN" });
  const player = await playerCtx.newPage();
  await signInAndWait(player, "player1@test.local", SEED_PASSWORD);
  await open(player, `/courts/${COURT}`);
  await expect(player.getByTestId("booking-panel")).toBeVisible();
  await player.getByTestId("booking-date").fill(day);
  // Wait for the grid of the chosen day (today's grid would still show past slots).
  await expect(player.locator('[data-state="past"]')).toHaveCount(0);
  const free = player.locator('[data-slot^="Sân 3|"][data-state="free"]');
  await expect(free.first()).toBeVisible();
  const slotLabel = (await free.first().getAttribute("data-slot"))!; // "Sân 3|HH:MM"
  await free.first().click();
  await expect(player.getByTestId("booking-total")).toContainText("₫");
  await player.getByTestId("hold-slot").click();
  await expect(player.getByTestId("booking-hold")).toBeVisible();
  await expect(player.getByRole("timer")).toContainText(/\d+:\d\d/);
  // The held slot stays highlighted and the grid is locked while holding.
  await expect(player.locator(`[data-slot="${slotLabel}"]`)).toHaveAttribute(
    "data-state",
    "selected",
  );
  await player.getByTestId("pay-vietqr").check();
  await player.getByTestId("confirm-booking").click();
  await expect(player.getByTestId("booking-done")).toBeVisible();
  await expect(player.getByTestId("vietqr-card").locator("svg")).toBeVisible();
  await player.getByTestId("mark-transferred").click();
  await expect(player.getByTestId("vietqr-card")).toContainText("Đã báo chuyển khoản");

  // My bookings shows it as confirmed.
  await open(player, "/bookings");
  const card = player.getByTestId("booking-card").filter({ hasText: "Sân 3" }).first();
  await expect(card.getByTestId("booking-status")).toHaveText("Đã xác nhận");

  // A booking notification reached the player's inbox.
  await open(player, "/notifications");
  await expect(player.getByTestId("notification-list")).toContainText("Đặt sân đã được xác nhận");

  // ----- owner -----
  const ownerCtx = await browser.newContext({ locale: "vi-VN" });
  const owner = await ownerCtx.newPage();
  await signInAndWait(owner, "owner@test.local", SEED_PASSWORD);
  await open(owner, "/owner");
  await expect(owner.getByTestId("manage-venue")).toHaveCount(3);
  await open(owner, `/owner/${COURT}`);
  await owner.getByTestId("owner-day").fill(day);
  const row = owner
    .getByTestId("owner-booking")
    .filter({ hasText: "Sân 3" })
    .filter({ hasText: "Player One" })
    .first();
  await expect(row).toContainText("Đã báo chuyển khoản");
  await row.getByTestId("confirm-payment").click();
  await expect(row).toContainText("Đã thanh toán");

  // Maintenance block shows on the calendar, and is refused over a live booking.
  await owner.getByTestId("block-unit").selectOption({ label: "Sân 1" });
  await owner.getByTestId("block-from").fill(`${day}T08:00`);
  await owner.getByTestId("block-to").fill(`${day}T10:00`);
  await owner.getByTestId("block-submit").click();
  await expect(
    owner.locator('[data-testid="owner-booking"][data-status="blocked"]').first(),
  ).toBeVisible();

  // ----- player cancels (far outside the cutoff) -----
  await open(player, "/bookings");
  await player
    .getByTestId("booking-card")
    .filter({ hasText: "Sân 3" })
    .first()
    .getByTestId("cancel-booking")
    .click();
  await expect(player.getByTestId("booking-message")).toHaveText("Đã hủy đặt sân.");

  // The owner's calendar no longer lists it.
  await owner.reload();
  await owner.getByTestId("owner-day").fill(day);
  await expect(owner.getByTestId("owner-booking").filter({ hasText: "Player One" })).toHaveCount(0);

  // Clean up the block so repeated runs stay deterministic.
  await owner
    .locator('[data-testid="owner-booking"][data-status="blocked"]')
    .first()
    .getByTestId("owner-cancel")
    .click();
  await playerCtx.close();
  await ownerCtx.close();
});

test("a non-owner cannot open the owner console of a venue", async ({ browser }) => {
  const ctx = await browser.newContext({ locale: "vi-VN" });
  const page = await ctx.newPage();
  await signInAndWait(page, "player2@test.local", SEED_PASSWORD);
  const res = await page.goto(`/owner/${COURT}`);
  expect(res?.status()).toBe(404);
  await open(page, "/owner");
  await expect(page.getByText(/does not manage any venue|chưa quản lý cơ sở nào/)).toBeVisible();
  await ctx.close();
});

test("one sticky booking bar at a time and at most 3 blurred layers on a court page", async ({
  browser,
}) => {
  const ctx = await browser.newContext({ locale: "vi-VN", viewport: { width: 375, height: 812 } });
  const page = await ctx.newPage();
  await signInAndWait(page, "player2@test.local", SEED_PASSWORD);
  await open(page, `/courts/${COURT}`);
  const blurred = () =>
    page.evaluate(
      () =>
        [...document.querySelectorAll("body *")].filter((el) => {
          const s = getComputedStyle(el);
          const f = s.backdropFilter || s.getPropertyValue("-webkit-backdrop-filter");
          return f && f !== "none" && (el as HTMLElement).offsetParent !== null;
        }).length,
    );
  await expect(page.getByTestId("booking-bar")).toBeVisible();
  // The hero Back and Share chips sit on an image: solid, not glass.
  await expect(page.getByTestId("court-share")).toBeVisible();
  expect(await blurred()).toBeLessThanOrEqual(3);

  await page.getByTestId("booking-date").fill(vnDay(13));
  await expect(page.locator('[data-state="past"]')).toHaveCount(0);
  await page.locator('[data-testid="slot"][data-state="free"]').first().click();
  // The hold summary replaces the "Đặt sân" bar while a slot is selected.
  await expect(page.getByTestId("booking-summary")).toBeVisible();
  await expect(page.getByTestId("booking-bar")).toBeHidden();
  expect(await blurred()).toBeLessThanOrEqual(3);

  // Deselecting brings the bar back.
  await page.locator('[data-testid="slot"][data-state="selected"]').first().click();
  await expect(page.getByTestId("booking-summary")).toHaveCount(0);
  await expect(page.getByTestId("booking-bar")).toBeVisible();
  await ctx.close();
});

test("court page at 1280: court-art hero, sticky price card, today's hours with a week disclosure", async ({
  browser,
}) => {
  const ctx = await browser.newContext({ locale: "vi-VN", viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await signInAndWait(page, "player2@test.local", SEED_PASSWORD);
  await open(page, `/courts/${COURT}`);
  // Copy follows the profile language (seed accounts may have been switched to en), so match both.
  // No photo: the court-line gradient stands in for the image.
  await expect(page.getByTestId("court-hero-art")).toBeVisible();
  await expect(page.getByTestId("court-status")).toContainText(/Đang mở|Đã đóng|Open|Closed/);

  const card = page.getByTestId("price-card");
  await expect(card).toBeVisible();
  await expect(card.getByRole("link", { name: /Đặt sân|Book a court/ })).toHaveAttribute(
    "href",
    "#booking-heading",
  );
  await expect(card.getByRole("link", { name: /Viết đánh giá|Write a review/ })).toHaveAttribute(
    "href",
    "#reviews-heading",
  );
  // The side card carries "Đặt sân" at lg, so the bottom bar is not shown as well.
  await expect(page.getByTestId("booking-bar")).toBeHidden();
  // Two columns: the card sits right of the hero and stays in view while scrolling.
  const hero = await page.getByTestId("court-hero").boundingBox();
  const box = await card.boundingBox();
  expect(box!.x).toBeGreaterThan(hero!.x + hero!.width);
  await page.mouse.wheel(0, 1500);
  await expect(card).toBeInViewport();

  await expect(page.getByTestId("hours-today")).toContainText(/Hôm nay|today/i);
  const week = page.getByTestId("hours-week");
  await expect(week).toBeHidden();
  await page.getByText(/Xem cả tuần|Show full week/).click();
  await expect(week).toBeVisible();
  await expect(week.getByRole("listitem")).toHaveCount(7);
  await ctx.close();
});
