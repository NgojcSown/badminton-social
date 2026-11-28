import { expect, test, type Page } from "@playwright/test";
import { SEED_PASSWORD, open, signInAndWait } from "./helpers";

/** Liquid Glass 04-accessibility §1.5: focus ring 3 px solid primary teal, 2 px offset, on every control. */
const PRIMARY = { light: "rgb(15, 118, 110)", dark: "rgb(45, 212, 191)" };

interface Ring {
  desc: string;
  width: string;
  style: string;
  offset: string;
  color: string;
}

/** Tabs through the page from the top and reads the computed outline of every focused element. */
async function tabRings(page: Page, stops: number): Promise<Ring[]> {
  const rings: Ring[] = [];
  for (let i = 0; i < stops; i++) {
    await page.keyboard.press("Tab");
    const ring = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body) return null;
      const s = getComputedStyle(el);
      const label = (
        el.getAttribute("data-testid") ??
        el.getAttribute("aria-label") ??
        el.textContent ??
        ""
      )
        .trim()
        .slice(0, 30);
      return {
        desc: `${el.tagName.toLowerCase()}[${label}]`,
        width: s.outlineWidth,
        style: s.outlineStyle,
        offset: s.outlineOffset,
        color: s.outlineColor,
      };
    });
    if (ring) rings.push(ring);
  }
  return rings;
}

for (const [name, width] of [
  ["desktop", 1280],
  ["mobile", 375],
] as const) {
  for (const scheme of ["light", "dark"] as const) {
    test(`shell controls show a 3 px teal focus ring with 2 px offset (${name}, ${scheme})`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.setViewportSize({ width, height: 800 });
      await signInAndWait(page, "player1@test.local", SEED_PASSWORD);
      await open(page, "/feed");
      const rings = await tabRings(page, 12);
      const descs = rings.map((r) => r.desc).join(", ");
      expect(rings.length, descs).toBeGreaterThanOrEqual(5);
      expect(rings[0]!.desc).toContain("skip-link");
      if (width < 1024) expect(descs).toContain("menu-button");
      const off = rings.filter(
        (r) =>
          r.width !== "3px" ||
          r.style !== "solid" ||
          r.offset !== "2px" ||
          r.color !== PRIMARY[scheme],
      );
      expect(off, descs).toEqual([]);
    });
  }
}

test("text inputs and textareas get the same ring, not the browser default", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await signInAndWait(page, "player1@test.local", SEED_PASSWORD);
  await open(page, "/feed");
  const field = page
    .locator("textarea, input[type=text], input[type=search], input:not([type])")
    .first();
  await field.focus();
  const ring = await field.evaluate((el) => {
    const s = getComputedStyle(el);
    return {
      width: s.outlineWidth,
      style: s.outlineStyle,
      offset: s.outlineOffset,
      color: s.outlineColor,
    };
  });
  expect(ring).toEqual({ width: "3px", style: "solid", offset: "2px", color: PRIMARY.light });
});
