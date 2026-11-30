import { expect, test, type Browser, type Page } from "@playwright/test";
import { SEED_PASSWORD, open, openUserMenu, signInAndWait } from "./helpers";

test.describe.configure({ timeout: 150_000 });

async function loginAs(browser: Browser, email: string): Promise<Page> {
  const ctx = await browser.newContext({ locale: "en-US" });
  const page = await ctx.newPage();
  await signInAndWait(page, email, SEED_PASSWORD);
  await open(page, "/feed");
  return page;
}

test("a player does not see the Admin entry", async ({ browser }) => {
  const player = await loginAs(browser, "player1@test.local");
  await openUserMenu(player);
  await expect(player.getByTestId("sign-out")).toBeVisible();
  await expect(player.getByTestId("menu-admin")).toHaveCount(0);
  await player.context().close();
});

test("admin opens payment reconciliation from the admin menu", async ({ browser }) => {
  const admin = await loginAs(browser, "admin@test.local");
  await open(admin, "/admin");
  await admin.locator('a[href="/admin/payments"]').click();
  await admin.waitForURL(/\/admin\/payments/);
  await expect(admin.getByTestId("reconciliation")).toBeVisible();
  await admin.context().close();
});

test("admin reaches the report queue from the nav, hides a reported post, and gates destructive actions", async ({
  browser,
}) => {
  const text = `E2E moderation ${Date.now()}`;
  const author = await loginAs(browser, "seed1@test.local");
  await author.getByTestId("composer-body").fill(text);
  await author.getByTestId("composer-submit").click({ force: true });
  const card = author.getByTestId("post-card").filter({ hasText: text });
  await expect(card).toBeVisible();

  const reporter = await loginAs(browser, "player1@test.local");
  const rcard = reporter.getByTestId("post-card").filter({ hasText: text });
  await rcard.getByTestId("report-post").click({ force: true });
  await reporter.getByTestId("report-post-reason").selectOption("spam");
  await expect(reporter.getByTestId("report-post-sent")).toBeVisible();

  const admin = await loginAs(browser, "admin@test.local");
  await openUserMenu(admin);
  await admin.getByTestId("menu-admin").click();
  await expect(admin.getByTestId("admin-links")).toBeVisible();
  await expect(admin.locator('a[href="/admin/courts"]')).toBeVisible();
  await expect(admin.locator('a[href="/admin/court-submissions"]')).toBeVisible();
  await admin.locator('a[href="/admin/reports"]').click();
  await admin.waitForURL(/\/admin\/reports/);

  const item = admin.getByTestId("report-item").filter({ hasText: text });
  await expect(item).toBeVisible();
  await expect(item.getByTestId("report-meta")).toContainText(/Reported by|Người báo cáo/);

  // A full load of the queue with a report row must hydrate cleanly (W-7: relative time was
  // computed from Date.now() during render, so server and client text differed: React #418).
  const errors: string[] = [];
  admin.on("pageerror", (e) => errors.push(e.message));
  await open(admin, "/admin/reports");
  await expect(item).toBeVisible();
  expect(errors).toEqual([]);
  await expect(item.getByTestId("report-meta")).toContainText(/ago|trước|now|bây giờ/);

  // Destructive action needs a reason before it can be confirmed.
  await item.getByTestId(/^remove_content-/).click();
  await expect(admin.getByTestId("confirm-action")).toBeDisabled();
  await admin.getByTestId("confirm-cancel").click();
  await expect(item).toBeVisible();

  await item.getByTestId(/^hide_content-/).click();
  await expect(item).toHaveCount(0);

  await admin.getByTestId("tab-done").click();
  await admin.waitForURL(/tab=done/);
  await expect(admin.getByTestId("report-item").filter({ hasText: text })).toBeVisible();

  await author
    .getByTestId("post-card")
    .filter({ hasText: text })
    .getByTestId("delete-post")
    .click({ force: true });
  for (const p of [author, reporter, admin]) await p.context().close();
});
