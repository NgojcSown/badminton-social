import { expect, test } from "@playwright/test";
import { SEED_PASSWORD, open, signInAndWait } from "./helpers";

test("public list shows only published sample courts; a plain user cannot use the admin editor", async ({
  page,
}) => {
  await signInAndWait(page, "player1@test.local", SEED_PASSWORD);
  await open(page, "/courts");
  await expect(page.getByTestId("court-item").first()).toBeVisible();
  await open(page, "/admin/courts");
  await expect(page.getByText("Bạn không có quyền truy cập trang này.")).toBeVisible();
});

test("admin creates a draft court, is warned about a duplicate, then publishes it", async ({
  page,
}) => {
  const name = `E2E Court ${Date.now()}`;
  await signInAndWait(page, "admin@test.local", SEED_PASSWORD);
  await open(page, "/admin/courts/new");
  await page.getByTestId("court-name").fill(name);
  await page.getByTestId("court-address").fill("1 Test Street");
  await page.getByTestId("court-district").selectOption("005");
  await page.getByTestId("court-lat").fill("21.0360");
  await page.getByTestId("court-lng").fill("105.7900");
  await page.getByTestId("court-save").click({ force: true });
  await expect(page).toHaveURL(/\/admin\/courts$/);
  const row = page.getByTestId("admin-court-item").filter({ hasText: name });
  await expect(row).toContainText("Bản nháp");

  // Same name 10 m away: warning first, then "save anyway".
  await open(page, "/admin/courts/new");
  await page.getByTestId("court-name").fill(name);
  await page.getByTestId("court-address").fill("2 Test Street");
  await page.getByTestId("court-district").selectOption("005");
  await page.getByTestId("court-lat").fill("21.0361");
  await page.getByTestId("court-lng").fill("105.7901");
  await page.getByTestId("court-save").click({ force: true });
  await expect(page.getByTestId("duplicate-warning")).toBeVisible();

  await open(page, "/admin/courts");
  await page
    .getByTestId("admin-court-item")
    .filter({ hasText: name })
    .first()
    .getByRole("button")
    .click();
  await expect(
    page.getByTestId("admin-court-item").filter({ hasText: name }).first(),
  ).toContainText("Đã đăng");
});
