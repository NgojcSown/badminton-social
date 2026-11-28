import { expect, test } from "@playwright/test";
import { open } from "./helpers";

const EVIDENCE = "../../docs/qa/evidence/ITA-88";

for (const lang of ["vi", "en"] as const) {
  test(`sign-up weak password is announced and focused (${lang})`, async ({ page }) => {
    await open(page, "/sign-up");
    if (lang === "en") await page.getByTestId("language-switcher").selectOption("en");
    await page.getByTestId("display-name").fill("Weak Pw");
    await page.getByTestId("email").fill("weak@test.local");
    await page.getByTestId("password").fill("short");
    await page.getByTestId("submit").click({ force: true });
    const pw = page.getByTestId("password");
    await expect(pw).toHaveAttribute("aria-invalid", "true");
    await expect(pw).toHaveAccessibleDescription(/\S/);
    await expect(pw).toBeFocused();
    await page.screenshot({ path: `${EVIDENCE}/signup-weak-pw-${lang}.png` });
  });

  test(`sign-in wrong password does not move the fields (${lang})`, async ({ page }) => {
    await open(page, "/sign-in");
    if (lang === "en") await page.getByTestId("language-switcher").selectOption("en");
    await page.getByTestId("email").fill("player1@test.local");
    await page.getByTestId("password").fill("wrong-password");
    const before = await page.getByTestId("password").boundingBox();
    await page.getByTestId("submit").click({ force: true });
    const alert = page.getByTestId("form-error");
    await expect(alert).toBeVisible();
    await expect(alert).toBeFocused();
    expect(await page.getByTestId("password").boundingBox()).toEqual(before);
    await page.screenshot({ path: `${EVIDENCE}/signin-wrong-pw-${lang}.png` });
  });
}
