import { describe, expect, it } from "vitest";
import {
  colors,
  contrastRatio,
  glass,
  glassForbiddenText,
  glassSolidNonTextPairs,
  glassSolidTextPairs,
  glassTextPairs,
  glassWorstBackdrops,
  over,
  type ColorName,
  type GlassLevel,
  nonTextContrastPairs,
  placeholderContrastPairs,
  textContrastPairs,
} from "../src/tokens";

describe("text token contrast (WCAG AA >= 4.5:1)", () => {
  for (const scheme of ["light", "dark"] as const) {
    for (const [fg, bg] of textContrastPairs) {
      it(`${scheme}: ${fg} on ${bg}`, () => {
        expect(contrastRatio(colors[scheme][fg], colors[scheme][bg])).toBeGreaterThanOrEqual(4.5);
      });
    }
  }
});

describe("non-text token contrast (WCAG 1.4.11 >= 3:1)", () => {
  for (const scheme of ["light", "dark"] as const) {
    for (const [fg, bg] of nonTextContrastPairs) {
      it(`${scheme}: ${fg} on ${bg}`, () => {
        expect(contrastRatio(colors[scheme][fg], colors[scheme][bg])).toBeGreaterThanOrEqual(3);
      });
    }
  }
});

describe("placeholder contrast (>= 4.5:1)", () => {
  for (const scheme of ["light", "dark"] as const) {
    for (const [fg, bg] of placeholderContrastPairs) {
      it(`${scheme}: ${fg} on ${bg}`, () => {
        expect(contrastRatio(colors[scheme][fg], colors[scheme][bg])).toBeGreaterThanOrEqual(4.5);
      });
    }
  }
});

describe("Liquid Glass solid pairs", () => {
  for (const scheme of ["light", "dark"] as const) {
    for (const [fg, bg] of glassSolidTextPairs) {
      it(`${scheme}: ${fg} on ${bg} >= 4.5`, () => {
        expect(contrastRatio(colors[scheme][fg], colors[scheme][bg])).toBeGreaterThanOrEqual(4.5);
      });
    }
    for (const [fg, bg] of glassSolidNonTextPairs) {
      it(`${scheme}: ${fg} on ${bg} >= 3`, () => {
        expect(contrastRatio(colors[scheme][fg], colors[scheme][bg])).toBeGreaterThanOrEqual(3);
      });
    }
  }
});

describe("Liquid Glass text on glass (worst backdrop)", () => {
  const worst = (scheme: "light" | "dark", text: ColorName, level: GlassLevel) =>
    Math.min(
      ...glassWorstBackdrops[scheme].map((bk) =>
        contrastRatio(
          colors[scheme][text],
          over(colors[scheme]["glass-tint"], glass.level[level].alpha, bk),
        ),
      ),
    );
  for (const scheme of ["light", "dark"] as const) {
    for (const [text, level, min] of glassTextPairs) {
      it(`${scheme}: ${text} on ${level} >= ${min}`, () => {
        expect(worst(scheme, text, level)).toBeGreaterThanOrEqual(min);
      });
    }
  }
  it("ports the documented numbers", () => {
    expect(worst("light", "foreground", "regular")).toBeCloseTo(8.94, 1);
    expect(worst("dark", "muted", "strong")).toBeCloseTo(5.14, 1);
    expect(worst("light", "primary", "strong")).toBeCloseTo(4.59, 1);
  });
  it("muted text is only allowed on strong glass: it fails on regular and clear", () => {
    for (const scheme of ["light", "dark"] as const) {
      expect(worst(scheme, "muted", "regular")).toBeLessThan(4.5);
      expect(worst(scheme, "muted", "clear")).toBeLessThan(4.5);
      expect(worst(scheme, "muted", "strong")).toBeGreaterThanOrEqual(4.5);
    }
    expect(glassTextPairs.filter(([t]) => t === "muted").every(([, l]) => l === "strong")).toBe(
      true,
    );
  });
  it("every forbidden role really fails 4.5:1 on its level", () => {
    for (const scheme of ["light", "dark"] as const)
      for (const level of ["clear", "regular"] as const)
        for (const role of glassForbiddenText[level])
          expect(worst(scheme, role, level)).toBeLessThan(4.5);
  });
});
