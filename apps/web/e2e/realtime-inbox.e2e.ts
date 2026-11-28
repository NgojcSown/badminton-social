import { expect, test } from "@playwright/test";
import { SEED_PASSWORD, open, signInAndWait } from "./helpers";

test("/messages and /notifications render with header badges mounted (D2) and survive navigation", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await signInAndWait(page, "player1@test.local", SEED_PASSWORD);

  for (let i = 0; i < 3; i++) {
    await open(page, "/messages");
    await expect(page.getByTestId("conversation-list")).toBeVisible();
    if (i === 2) await page.screenshot({ path: "../../docs/qa/evidence/r1-fixes/d2-messages.png" });
    await open(page, "/notifications");
    await expect(page.getByTestId("notification-list")).toBeVisible();
    if (i === 2)
      await page.screenshot({ path: "../../docs/qa/evidence/r1-fixes/d2-notifications.png" });
  }
  expect(errors.filter((m) => m.includes("postgres_changes"))).toEqual([]);
});
