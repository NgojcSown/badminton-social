import { expect, test } from "@playwright/test";
import { SEED_PASSWORD, open, signInAndWait } from "./helpers";

// ITA-150: the discoverable switch read profiles.discoverable directly, which has no SELECT grant (403).
test("partners page loads without 4xx and the discoverable switch shows the stored value", async ({
  page,
}) => {
  const failed: string[] = [];
  page.on("response", (res) => {
    if (res.url().includes("/rest/v1/") && res.status() >= 400) {
      failed.push(`${res.status()} ${res.request().method()} ${res.url()}`);
    }
  });
  await signInAndWait(page, "player2@test.local", SEED_PASSWORD);

  await open(page, "/partners");
  const toggle = page.getByTestId("discoverable");
  await expect(toggle).toBeChecked();

  try {
    await toggle.uncheck();
    await expect(toggle).not.toBeChecked();
    await page.waitForLoadState("networkidle");
    await open(page, "/partners");
    await expect(page.getByTestId("discoverable")).not.toBeChecked();
  } finally {
    // Leave the seed account discoverable for other specs.
    await page.getByTestId("discoverable").check();
    await page.waitForLoadState("networkidle");
  }
  await open(page, "/partners");
  await expect(page.getByTestId("discoverable")).toBeChecked();

  expect(failed).toEqual([]);
});
