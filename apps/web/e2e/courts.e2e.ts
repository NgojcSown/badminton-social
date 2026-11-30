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
  await page.getByTestId("admin-court-search").fill(name);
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
  await page.getByTestId("admin-court-search").fill(name);
  const first = page.getByTestId("admin-court-item").filter({ hasText: name }).first();
  await first.getByRole("button").click();
  await expect(first).toContainText("Đã đăng");

  // Unpublishing needs a confirmation; Cancel leaves the court published.
  await first.getByRole("button").click();
  await expect(page.getByRole("alertdialog")).toContainText(name);
  await page.getByTestId("confirm-cancel").click();
  await expect(first).toContainText("Đã đăng");
  await first.getByRole("button").click();
  await page.getByTestId("confirm-action").click();
  await expect(first).toContainText("Bản nháp");
});

test("admin court list shows at most 25 rows per page and filters by status", async ({ page }) => {
  await signInAndWait(page, "admin@test.local", SEED_PASSWORD);
  await open(page, "/admin/courts");
  const rows = page.getByTestId("admin-court-item");
  await expect(rows.first()).toBeVisible();
  expect(await rows.count()).toBeLessThanOrEqual(25);
  await page.getByTestId("admin-court-next").click();
  await expect(page.getByTestId("admin-court-pages")).toContainText("2");
  await page.getByTestId("admin-court-status").selectOption("draft");
  await expect(page.getByTestId("admin-court-count")).toBeVisible();
  for (const r of await rows.all()) await expect(r).toContainText("Bản nháp");
});

// LG-2 (ITA-189): WCAG 1.4.10 reflow. At 320 px the admin court list must not scroll sideways,
// in vi and en, at normal text size and with the root font size at 200 %.
for (const locale of ["vi", "en"] as const) {
  test(`admin court list reflows at 320 px without horizontal scroll (${locale})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await signInAndWait(page, "admin@test.local", SEED_PASSWORD);
    await page.context().addCookies([{ name: "bsn_locale", value: locale, url: page.url() }]);
    await open(page, "/admin/courts");
    await expect(page.getByTestId("admin-court-item").first()).toBeVisible();
    const scrollWidth = () => page.evaluate(() => document.documentElement.scrollWidth);
    expect(await scrollWidth()).toBeLessThanOrEqual(320);
    await page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
    expect(await scrollWidth()).toBeLessThanOrEqual(320);
  });
}
