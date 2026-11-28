import { expect, test, type Page } from "@playwright/test";
import { SEED_PASSWORD, open, signInAndWait } from "./helpers";

const COURT = "b00c0000-0000-4000-8000-000000000001";
const vnDay = (offset: number) =>
  new Date(Date.now() + 7 * 3600_000 + offset * 86_400_000).toISOString().slice(0, 10);

/** Holds the first free Sân 3 slot of `day` and starts the sandbox payment; returns once the checkout page is shown. */
async function holdAndPay(page: Page, day: string, kind: "deposit" | "full") {
  await open(page, `/courts/${COURT}`);
  await page.getByTestId("booking-date").fill(day);
  await expect(page.locator('[data-state="past"]')).toHaveCount(0);
  const free = page.locator('[data-slot^="Sân 3|"][data-state="free"]');
  await expect(free.first()).toBeVisible();
  await free.first().click();
  await page.getByTestId("hold-slot").click();
  await expect(page.getByTestId("booking-hold")).toBeVisible();
  await page.getByTestId("pay-online").check();
  await page.getByTestId(`pay-type-${kind}`).check();
  await page.getByTestId("confirm-booking").click();
  await expect(page).toHaveURL(/\/pay\/checkout\?payment=/);
  await expect(page.getByTestId("sandbox-banner")).toContainText("SANDBOX");
}

test("sandbox checkout: success confirms, fail releases the slot, cancel refunds; owner reconciliation shows it", async ({
  browser,
  request,
}) => {
  const day = vnDay(17);
  const ctx = await browser.newContext({ locale: "vi-VN" });
  const player = await ctx.newPage();
  await signInAndWait(player, "player1@test.local", SEED_PASSWORD);
  // The account language comes from profiles.locale (seed: en); the assertions below are Vietnamese.
  await ctx.addCookies([{ name: "bsn_locale", value: "vi", url: player.url() }]);

  // ----- success path (full payment) -----
  await holdAndPay(player, day, "full");
  await expect(player.getByTestId("pay-amount")).toContainText("₫");
  const paymentId = new URL(player.url()).searchParams.get("payment")!;

  // The mobile bridge: an allow-listed deep link is forwarded, anything else is refused (checked before the payment settles).
  const bad = await request.get(`/pay/return?payment=${paymentId}&to=https://evil.example/x`);
  expect(bad.status()).toBe(400);

  await player.getByTestId("pay-success").click();
  await expect(player).toHaveURL(/\/bookings\?payment=.*status=succeeded/);
  await expect(player.getByTestId("payment-result")).toContainText("Thanh toán thành công");
  const card = player.getByTestId("booking-card").filter({ hasText: "Sân 3" }).first();
  await expect(card.getByTestId("booking-status")).toHaveText("Đã xác nhận");
  await expect(card).toContainText("Thanh toán online");

  const bridge = await request.get(
    `/pay/return?payment=${paymentId}&to=${encodeURIComponent("badminton-social://pay/result")}`,
  );
  expect(bridge.status()).toBe(200);
  expect(await bridge.text()).toContain(
    `badminton-social://pay/result?payment=${paymentId}&amp;status=succeeded`,
  );

  // Paying again (replaying the button) changes nothing: the checkout shows the settled state.
  await open(player, `/pay/checkout?payment=${paymentId}`);
  await expect(player.getByTestId("pay-done")).toContainText("Đã thanh toán");
  await expect(player.getByTestId("sandbox-form")).toHaveCount(0);

  // ----- failure path (deposit): the slot is free again -----
  await holdAndPay(player, day, "deposit");
  await player.getByTestId("pay-fail").click();
  await expect(player.getByTestId("payment-result")).toContainText("Thanh toán thất bại");
  await open(player, `/courts/${COURT}`);
  await player.getByTestId("booking-date").fill(day);
  await expect(player.locator('[data-slot^="Sân 3|"][data-state="free"]').first()).toBeVisible();

  // ----- cancel the paid booking: refund -----
  await open(player, "/bookings");
  await player
    .getByTestId("booking-card")
    .filter({ hasText: "Thanh toán online" })
    .filter({ hasText: "Đã xác nhận" })
    .first()
    .getByTestId("cancel-booking")
    .click();
  await expect(player.getByTestId("booking-message")).toHaveText("Đã hủy đặt sân.");
  await open(player, "/notifications");
  await expect(player.getByTestId("notification-list")).toContainText("hoàn tiền");

  // ----- owner reconciliation -----
  const ownerCtx = await browser.newContext({ locale: "vi-VN", acceptDownloads: true });
  const owner = await ownerCtx.newPage();
  await signInAndWait(owner, "owner@test.local", SEED_PASSWORD);
  await ownerCtx.addCookies([{ name: "bsn_locale", value: "vi", url: owner.url() }]);
  await open(owner, `/owner/${COURT}`);
  await owner.getByTestId("tab-payments").click();
  await expect(owner.getByTestId("recon-rows")).toBeVisible();
  await expect(
    owner.getByTestId("recon-row").filter({ hasText: "Đã hoàn tiền" }).first(),
  ).toBeVisible();
  await expect(
    owner.getByTestId("recon-row").filter({ hasText: "Thất bại" }).first(),
  ).toBeVisible();
  const download = owner.waitForEvent("download");
  await owner.getByTestId("recon-export").click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^payments-\d{4}-\d{2}-\d{2}_\d{4}-\d{2}-\d{2}\.csv$/);

  await ctx.close();
  await ownerCtx.close();
});

test("the checkout page of an unknown payment says so, and a player cannot open the admin reconciliation", async ({
  browser,
  page,
}) => {
  await page.goto("/pay/checkout?payment=00000000-0000-4000-8000-000000000000");
  await expect(page.getByText("Không tìm thấy giao dịch này.")).toBeVisible();
  const ctx = await browser.newContext({ locale: "vi-VN" });
  const p = await ctx.newPage();
  await signInAndWait(p, "player2@test.local", SEED_PASSWORD);
  await open(p, "/admin/payments");
  await expect(p.getByTestId("reconciliation")).toHaveCount(0);
  await ctx.close();
});
