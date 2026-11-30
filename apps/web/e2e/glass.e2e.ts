import { expect, test, type Page } from "@playwright/test";
import { SEED_PASSWORD, open, signInAndWait } from "./helpers";

/** Computed backdrop-filter of every glass layer on the page, keyed by its glass class. */
const glassFilters = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>(".glass-subtle, .glass-regular, .glass-strong")].map(
      (el) => {
        const cs = getComputedStyle(el);
        return {
          level: [...el.classList].find((c) => c.startsWith("glass-")),
          filter: cs.backdropFilter,
          bg: cs.backgroundColor,
        };
      },
    ),
  );

const topBar = (page: Page) => page.getByRole("banner").locator(".glass-regular").first();

// LG-1 (ITA-188): the production CSS must keep the unprefixed backdrop-filter:none in the
// reduced-transparency rule, or the blur stays computed behind the opaque fallback.
test("reduce transparency removes the blur from every glass layer (production CSS)", async ({
  page,
}) => {
  await signInAndWait(page, "player1@test.local", SEED_PASSWORD);
  await open(page, "/feed");
  expect(await topBar(page).evaluate((el) => getComputedStyle(el).backdropFilter)).toContain(
    "blur(",
  );

  await page.evaluate(() => window.localStorage.setItem("bsn_reduce_transparency", "1"));
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-transparency", "reduced");
  await expect(topBar(page)).toBeAttached();

  const layers = await glassFilters(page);
  expect(layers.length).toBeGreaterThan(0);
  for (const layer of layers) {
    expect(layer, `${layer.level} keeps a blur`).toMatchObject({ filter: "none" });
    expect(layer.bg, `${layer.level} is not opaque`).toMatch(/^rgb\(\d+, \d+, \d+\)$/);
  }

  await page.evaluate(() => window.localStorage.removeItem("bsn_reduce_transparency"));
});
