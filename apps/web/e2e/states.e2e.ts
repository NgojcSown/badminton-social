import { expect, test } from "@playwright/test";
import { SEED_PASSWORD, open, signInAndWait } from "./helpers";

for (const [locale, title, home] of [
  ["vi", "Không tìm thấy trang", "Về trang chủ"],
  ["en", "Page not found", "Go home"],
] as const) {
  test(`unknown route shows the localized not-found page (${locale})`, async ({
    page,
    baseURL,
  }) => {
    await signInAndWait(page, "player1@test.local", SEED_PASSWORD);
    await page.context().addCookies([{ name: "bsn_locale", value: locale, url: baseURL! }]);
    await open(page, "/khong-ton-tai-xyz");
    await expect(page.getByTestId("not-found")).toContainText(title);
    await expect(page.getByRole("banner")).toBeVisible();
    await page.screenshot({ path: `../../docs/qa/evidence/ITA-89/not-found-${locale}.png` });
    await page.getByRole("link", { name: home }).click();
    await expect(page).toHaveURL(/\/(feed)?$/);
  });
}

for (const [locale, route] of [
  ["vi", "feed"],
  ["en", "partners"],
  ["vi", "courts"],
  ["en", "messages"],
] as const) {
  test(`slow navigation shows the ${route} skeleton (${locale})`, async ({ page, baseURL }) => {
    await signInAndWait(page, "player1@test.local", SEED_PASSWORD);
    await page.context().addCookies([{ name: "bsn_locale", value: locale, url: baseURL! }]);
    await open(page, "/clubs");
    await page.route(`**/${route}?_rsc*`, async (r) => {
      await new Promise((res) => setTimeout(res, 2500));
      await r.continue();
    });
    await page.evaluate(
      (to) =>
        (window as unknown as { next: { router: { push(u: string): void } } }).next.router.push(
          `/${to}`,
        ),
      route,
    );
    await expect(page.getByTestId(`loading-${route}`)).toBeVisible();
    await page.screenshot({
      path: `../../docs/qa/evidence/ITA-89/skeleton-${route}-${locale}.png`,
    });
  });
}
