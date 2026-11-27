import { describe, expect, it } from "vitest";
import { colors, contrastRatio, textContrastPairs } from "../src/tokens";

describe("text token contrast (WCAG AA >= 4.5:1)", () => {
  for (const scheme of ["light", "dark"] as const) {
    for (const [fg, bg] of textContrastPairs) {
      it(`${scheme}: ${fg} on ${bg}`, () => {
        expect(contrastRatio(colors[scheme][fg], colors[scheme][bg])).toBeGreaterThanOrEqual(4.5);
      });
    }
  }
});
