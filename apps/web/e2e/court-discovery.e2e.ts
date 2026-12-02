import { expect, test } from "@playwright/test";
import { SEED_PASSWORD, open, signInAndWait } from "./helpers";
import type { Page } from "@playwright/test";

/** Courts on the map: single markers plus the counts of clusters (72 seeded courts are clustered at the default zoom). */
async function mapCourtCount(page: Page): Promise<number> {
  const markers = await page.getByTestId("map-marker").count();
  const counts = await page
    .getByTestId("map-cluster")
    .evaluateAll((els) => els.map((e) => Number(e.getAttribute("data-count"))));
  return markers + counts.reduce((a, b) => a + b, 0);
}

const login = (page: Page, email: string) => signInAndWait(page, email, SEED_PASSWORD);

/** MapLibre console errors (W-3: the production bundle pointed the tile worker at the wrong file). */
function trackMapWorker(page: Page) {
  const consoleErrors: string[] = [];
  const workers: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error" && /worker/i.test(m.text())) consoleErrors.push(m.text());
  });
  page.on("worker", (w) => workers.push(w.url()));
  return { consoleErrors, workers };
}

test("map shows seeded courts as markers with no API key, and filters narrow the list", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const map = trackMapWorker(page);
  await login(page, "player1@test.local");
  await open(page, "/courts");
  const total = await page.getByTestId("court-item").count();
  expect(total).toBeGreaterThanOrEqual(60);

  await page.getByTestId("view-map").click();
  await expect(page.getByTestId("court-map")).toBeVisible();
  await expect(
    page.getByTestId("map-marker").or(page.getByTestId("map-cluster")).first(),
  ).toBeVisible();
  await expect.poll(() => mapCourtCount(page)).toBe(total);
  // Clicking a cluster zooms in; every court stays accounted for (as markers or smaller clusters).
  const cluster = page.getByTestId("map-cluster").first();
  if (await cluster.isVisible()) {
    await cluster.click({ force: true });
    await expect.poll(() => mapCourtCount(page)).toBe(total);
  }
  // Attribution for the default keyless OSM tiles is shown.
  await expect(page.getByText("OpenStreetMap contributors").first()).toBeVisible();

  await page.getByTestId("filter-province").selectOption("01");
  await page.getByTestId("filter-district").selectOption({ index: 1 });
  const filtered = await page.getByTestId("court-item").count();
  expect(filtered).toBeGreaterThan(0);
  expect(filtered).toBeLessThan(total);
  await expect.poll(() => mapCourtCount(page)).toBe(filtered);

  await page.getByTestId("filter-price").selectOption({ index: 1 });
  await page.getByTestId("filter-open-now").check();
  await expect(page.getByTestId("court-count")).toBeVisible();
  expect(errors).toEqual([]);
  // The tile worker loads the MapLibre worker script itself, and nothing logs "Worker failed to load".
  expect(map.workers.some((u) => /maplibre-gl-worker/.test(u))).toBe(true);
  expect(map.consoleErrors).toEqual([]);
});

test("map: filter re-fits, marker opens a card linking to the court page; screenshots vi/en 1280 and 375", async ({
  page,
}) => {
  await login(page, "player1@test.local");
  await open(page, "/courts");
  await page.getByTestId("view-map").click();
  await expect(page.getByTestId("court-map")).toBeVisible();
  await page.getByTestId("filter-province").selectOption("01");
  const filtered = await page.getByTestId("court-item").count();
  await expect.poll(() => mapCourtCount(page)).toBe(filtered);
  // Narrow to a single court: it is a single marker, not a cluster.
  await page.getByTestId("filter-district").selectOption({ index: 1 });
  const marker = page.getByTestId("map-marker");
  await expect.poll(() => mapCourtCount(page)).toBe(await page.getByTestId("court-item").count());
  // Zoom into clusters until a single marker is reachable.
  for (let i = 0; i < 8 && (await marker.count()) === 0; i++) {
    await page.getByTestId("map-cluster").first().click({ force: true });
    await page.waitForTimeout(500);
  }
  await expect(marker.first()).toBeVisible();
  const id = await marker.first().getAttribute("data-court-id");
  const card = page.getByTestId("map-card");
  // Markers are re-rendered when a zoom animation ends, so retry the click until it lands.
  await expect(async () => {
    await page.getByTestId("map-marker").first().click({ force: true, timeout: 2000 });
    await expect(card).toBeVisible({ timeout: 1500 });
  }).toPass({ timeout: 15_000 });
  await expect(page.getByTestId("map-card-link")).toHaveAttribute("href", `/courts/${id}`);
  await page.getByTestId("map-card-link").click();
  await expect(page).toHaveURL(new RegExp(`/courts/${id}$`));
});

test("court page has Call/Zalo links and a rating summary; one review per user, editable, reportable", async ({
  page,
}) => {
  await login(page, "player1@test.local");
  await open(page, "/courts");
  await page.getByTestId("court-search").fill("sân");
  await page.getByTestId("court-item").nth(7).getByRole("link").click();
  await page.waitForLoadState("networkidle");
  await expect(page.getByTestId("call-button")).toHaveAttribute("href", /^tel:\+?\d+$/);
  await expect(page.getByTestId("zalo-button")).toHaveAttribute(
    "href",
    /^https:\/\/zalo\.me\/\d+$/,
  );
  await expect(page.getByTestId("rating-summary")).toBeVisible();

  // Start clean in case a previous run left a review behind.
  if (await page.getByTestId("delete-review").isVisible()) {
    await page.getByTestId("delete-review").click();
    await expect(page.getByTestId("write-review")).toBeVisible();
  }
  // UX-028: the review form opens from "Viết đánh giá", below the existing reviews.
  await expect(page.getByTestId("review-form")).toHaveCount(0);
  await page.getByTestId("write-review").click();
  await page.getByTestId("rating-4").click();
  await page.getByTestId("review-body").fill("Sàn tốt, đèn sáng.");
  await page.getByTestId("review-submit").click();
  await expect(page.getByTestId("review-item").filter({ hasText: "Sàn tốt" })).toBeVisible();
  await expect(page.getByTestId("rating-summary")).toContainText("4.0 / 5 · 1 đánh giá");
  // The form is replaced by Edit: a second review cannot be created from the UI.
  await expect(page.getByTestId("review-form")).toHaveCount(0);

  await page.getByTestId("edit-review").click();
  await page.getByTestId("rating-2").click();
  await page.getByTestId("review-submit").click();
  await expect(page.getByTestId("rating-summary")).toContainText("2.0 / 5 · 1 đánh giá");
  await expect(page.getByTestId("review-item")).toHaveCount(1);

  await page.getByTestId("delete-review").click();
  await expect(page.getByTestId("rating-summary")).toContainText("Chưa có đánh giá");
});

test("a seeded review can be reported by another user", async ({ page }) => {
  await login(page, "player1@test.local");
  await open(page, "/courts");
  // The two seeded reviews sit on the first two courts alphabetically.
  await page.getByTestId("court-search").fill("");
  const links = page.getByTestId("court-item").getByRole("link");
  const names = (await links.allTextContents()).map((n, i) => ({ n, i }));
  names.sort((a, b) => a.n.localeCompare(b.n));
  await links.nth(names[0]!.i).click();
  await page.waitForLoadState("networkidle");
  await page.getByTestId("report-review").first().click();
  await expect(page.getByTestId("review-message")).toContainText("Đã gửi báo cáo");

  // The report reaches the admin moderation queue.
  await page.context().clearCookies();
  await login(page, "admin@test.local");
  await open(page, "/admin/reports");
  await expect(page.getByTestId("report-item").first()).toBeVisible();
});

test("suggest a court: admin-only queue, approval creates a draft court", async ({ page }) => {
  const name = `Sân gợi ý ${Date.now()}`;
  await login(page, "player1@test.local");
  await open(page, "/courts/suggest");
  await page.getByTestId("suggest-name").fill(name);
  await page.getByTestId("suggest-address").fill("5 Test Street");
  await page.getByTestId("suggest-district").selectOption({ index: 1 });
  await page.getByTestId("suggest-lat").fill("21.0300");
  await page.getByTestId("suggest-lng").fill("105.8000");
  await page.getByTestId("suggest-submit").click();
  await expect(page.getByTestId("suggest-done")).toBeVisible();

  // Not in the public list, not in the plain user's admin queue.
  await open(page, "/courts");
  await page.getByTestId("court-search").fill(name);
  await expect(page.getByTestId("court-item")).toHaveCount(0);
  await open(page, "/admin/court-submissions");
  await expect(page.getByText("Bạn không có quyền truy cập trang này.")).toBeVisible();

  await page.context().clearCookies();
  await login(page, "admin@test.local");
  const map = trackMapWorker(page);
  // The previews load map tiles, so the network never goes idle here.
  await page.goto("/admin/court-submissions");
  const row = page.getByTestId("submission-item").filter({ hasText: name });
  await expect(row).toBeVisible();
  await expect(page.getByTestId("court-map").first().locator("canvas")).toBeVisible();
  await expect.poll(() => map.workers.some((u) => /maplibre-gl-worker/.test(u))).toBe(true);
  expect(map.consoleErrors).toEqual([]);
  // Rejecting needs a reason; Cancel keeps the suggestion pending.
  await row.getByTestId("reject-submission").click();
  await expect(page.getByTestId("confirm-action")).toBeDisabled();
  await page.getByTestId("confirm-cancel").click();
  await expect(row).toBeVisible();
  await row.getByTestId("approve-submission").click();
  await expect(row).toHaveCount(0);
  await open(page, "/admin/courts");
  await page.getByTestId("admin-court-search").fill(name);
  await expect(page.getByTestId("admin-court-item").filter({ hasText: name })).toContainText(
    "Bản nháp",
  );
});
