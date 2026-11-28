import { describe, expect, it } from "vitest";
import {
  colors,
  contrastRatio,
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
