import { expect, test, type Page } from "@playwright/test";
import { SEED_PASSWORD, open, signInAndWait } from "./helpers";

// Seeded conversation between player1 and player3 (supabase/seed_r1.sql).
const CONV = "c0c0c0c0-0000-4000-8000-000000000002";
const UNKNOWN = "99999999-9999-4999-8999-999999999999";

/** Records every 403 from the Supabase REST API while the page is open. */
function watch403(page: Page): string[] {
  const forbidden: string[] = [];
  page.on("response", (r) => {
    if (r.status() === 403 && r.url().includes("/rest/v1/")) forbidden.push(r.url());
  });
  return forbidden;
}

for (const [email, id] of [
  ["player2@test.local", CONV],
  ["admin@test.local", CONV],
  ["player1@test.local", UNKNOWN],
  ["player1@test.local", "not-a-uuid"],
] as const) {
  test(`ITA-151: ${email} on /messages/${id} gets not-found and no 403`, async ({ page }) => {
    await signInAndWait(page, email, SEED_PASSWORD);
    const forbidden = watch403(page);
    await open(page, `/messages/${id}`);
    await expect(page.getByTestId("not-found")).toBeVisible();
    await expect(page.getByTestId("chat-input")).toHaveCount(0);
    expect(forbidden).toEqual([]);
    await page.screenshot({
      path: `../../docs/qa/evidence/ITA-151/${email.split("@")[0]}-${id.slice(0, 8)}.png`,
    });
  });
}

test("ITA-151: a participant still opens the conversation without 403s", async ({ page }) => {
  await signInAndWait(page, "player1@test.local", SEED_PASSWORD);
  const forbidden = watch403(page);
  await open(page, `/messages/${CONV}`);
  await expect(page.getByTestId("not-found")).toHaveCount(0);
  await expect(page.getByTestId("chat-input")).toBeVisible();
  expect(forbidden).toEqual([]);
});

test("ITA-145: two-pane messages at 1280, one pane at 375", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await signInAndWait(page, "player1@test.local", SEED_PASSWORD);
  await open(page, "/messages");
  await expect(page.getByTestId("messages-choose")).toBeVisible();
  await expect(page.getByTestId("conversation-list")).toBeVisible();
  await page.getByTestId("conversation-item").first().click();
  await expect(page).toHaveURL(/\/messages\/[0-9a-f-]{36}$/);
  await expect(page.getByTestId("chat-input")).toBeVisible();
  await expect(page.getByTestId("conversation-list")).toBeVisible();
  await expect(page.getByTestId("messages-choose")).toHaveCount(0);
  await expect(page.locator('[data-testid="conversation-item"][aria-current="page"]')).toHaveCount(
    1,
  );
  await expect(page.getByTestId("chat-thread")).toBeFocused();
  await page.setViewportSize({ width: 375, height: 800 });
  await expect(page.getByTestId("conversation-list")).toBeHidden();
  await expect(page.getByTestId("chat-input")).toBeVisible();
});
