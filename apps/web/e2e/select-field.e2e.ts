import { expect, test, type Locator, type Page } from "@playwright/test";
import { SEED_PASSWORD, open, signInAndWait } from "./helpers";

/** ITA-196 (design audit E, W1-W4): one SelectField, chevron drawn by us, clear of the rounded edge. */
const EVIDENCE = "../../docs/qa/evidence/ITA-196";
const PRIMARY = { light: "rgb(15, 118, 110)", dark: "rgb(45, 212, 191)" };

test.use({ deviceScaleFactor: 2 });

async function chevron(select: Locator) {
  return select.evaluate((el) => {
    const svg = el.parentElement!.querySelector("svg")!;
    const s = el.getBoundingClientRect();
    const c = svg.getBoundingClientRect();
    const muted = getComputedStyle(document.documentElement).getPropertyValue("--color-muted");
    return {
      appearance: getComputedStyle(el).appearance,
      gap: Math.round(s.right - c.right),
      textRoom: Math.round(c.left - s.left),
      selectRight: s.right,
      color: getComputedStyle(svg).color,
      muted: `rgb(${muted.trim().split(/\s+/).join(", ")})`,
      events: getComputedStyle(svg).pointerEvents,
    };
  });
}

async function expectChevron(select: Locator) {
  const c = await chevron(select);
  expect(c.appearance).toBe("none");
  expect(c.gap).toBeGreaterThanOrEqual(12);
  expect(c.textRoom).toBeGreaterThan(0);
  expect(c.color).toBe(c.muted);
  expect(c.events).toBe("none");
  return c;
}

/** Crop around a control with room for the 3 px ring + 2 px offset. */
async function shot(page: Page, target: Locator, file: string) {
  const b = (await target.boundingBox())!;
  const pad = 12;
  await page.screenshot({
    path: `${EVIDENCE}/${file}`,
    clip: {
      x: Math.max(0, b.x - pad),
      y: Math.max(0, b.y - pad),
      width: b.width + 2 * pad,
      height: b.height + 2 * pad,
    },
  });
}

async function setLocale(page: Page, locale: "vi" | "en") {
  await page.context().addCookies([{ name: "bsn_locale", value: locale, url: page.url() }]);
}

for (const [name, width] of [
  ["1280", 1280],
  ["375", 375],
] as const) {
  for (const scheme of ["light", "dark"] as const) {
    for (const locale of ["vi", "en"] as const) {
      test(`language picker select: chevron 12 px clear, token colour, focus and disabled (${name}, ${scheme}, ${locale})`, async ({
        page,
      }) => {
        await page.emulateMedia({ colorScheme: scheme });
        await page.setViewportSize({ width, height: 800 });
        await open(page, "/sign-in");
        await setLocale(page, locale);
        await open(page, "/sign-up");
        const lang = page.getByTestId("language-switcher");
        const c = await expectChevron(lang);
        // W4: the header picker keeps the capsule's 16 px right padding.
        expect(c.selectRight).toBeLessThanOrEqual(width - 16);
        // UX-036: sign-up has no language field of its own; it follows the header picker.
        await expect(page.getByTestId("locale")).toHaveCount(0);

        const header = page.getByRole("banner");
        await header.screenshot({ path: `${EVIDENCE}/header-${locale}-${scheme}-${name}.png` });
        await shot(
          page,
          lang.locator("xpath=../.."),
          `header-locale-${locale}-${scheme}-${name}.png`,
        );

        // Focus ring: the global 3 px teal ring with 2 px offset, not cut by the wrapper.
        await lang.focus();
        await page.keyboard.press("Shift+Tab");
        await page.keyboard.press("Tab");
        const ring = await lang.evaluate((el) => [
          getComputedStyle(el).outlineWidth,
          getComputedStyle(el).outlineColor,
        ]);
        expect(ring).toEqual(["3px", PRIMARY[scheme]]);
        await shot(
          page,
          lang.locator("xpath=../.."),
          `header-locale-focus-${locale}-${scheme}-${name}.png`,
        );

        // Disabled: select and chevron dim together.
        await lang.evaluate((el) => ((el as HTMLSelectElement).disabled = true));
        const dim = await lang.evaluate((el) => ({
          select: getComputedStyle(el).opacity,
          svg: getComputedStyle(el.parentElement!.querySelector("svg")!).opacity,
        }));
        expect(dim).toEqual({ select: "0.5", svg: "0.5" });
        await shot(
          page,
          lang.locator("xpath=../.."),
          `header-locale-disabled-${locale}-${scheme}-${name}.png`,
        );
      });
    }
  }
}

test("signed-in selects (clubs filters, profile) use the shared SelectField", async ({ page }) => {
  for (const width of [1280, 375]) {
    await page.setViewportSize({ width, height: 900 });
    await signInAndWait(page, "player1@test.local", SEED_PASSWORD);
    await open(page, "/clubs");
    await page.getByTestId("open-create-club").click({ force: true });
    const form = page.getByTestId("create-club-form");
    const clubSelects = form.locator("select");
    expect(await clubSelects.count()).toBe(3);
    for (const s of await clubSelects.all()) await expectChevron(s);
    await form.screenshot({ path: `${EVIDENCE}/clubs-create-${width}.png` });
    await open(page, "/profile");
    const level = page.getByTestId("profile-level");
    await expectChevron(level);
    // The in-form variant gets the same focus ring and disabled dimming as the header picker.
    await level.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    expect(await level.evaluate((el) => getComputedStyle(el).outlineWidth)).toBe("3px");
    const dim = await level.evaluate((el) => {
      (el as HTMLSelectElement).disabled = true;
      return {
        select: getComputedStyle(el).opacity,
        svg: getComputedStyle(el.parentElement!.querySelector("svg")!).opacity,
      };
    });
    expect(dim).toEqual({ select: "0.5", svg: "0.5" });
    await level.evaluate((el) => ((el as HTMLSelectElement).disabled = false));
    await page
      .getByTestId("profile-level")
      .locator("xpath=../..")
      .screenshot({ path: `${EVIDENCE}/profile-level-${width}.png` });
    // Reflow: the profile selects never push the page sideways.
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
    await page.context().clearCookies();
  }
});
