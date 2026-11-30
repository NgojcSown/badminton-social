import assert from "node:assert/strict";
import test from "node:test";
import { colors, contrastRatio } from "../../../packages/ui/src/tokens.ts";
import { switchColors } from "./switch-colors.ts";

const triplet = (c: string) => c.replace(/^rgb\(|\)$/g, "").replace(/,/g, "");

for (const scheme of ["light", "dark"] as const) {
  test(`switchColors (${scheme}) sets the off track, thumb and iOS background from tokens`, () => {
    const s = switchColors(colors[scheme]);
    const c = colors[scheme];
    assert.equal(s.trackColor.false, `rgb(${c.control})`);
    assert.equal(s.ios_backgroundColor, `rgb(${c.control})`);
    assert.equal(s.trackColor.true, `rgb(${c.primary})`);
    assert.equal(s.thumbColor, `rgb(${c.card})`);
  });

  test(`switchColors (${scheme}): the thumb stands out from both tracks (3:1, WCAG 1.4.11)`, () => {
    const s = switchColors(colors[scheme]);
    const thumb = triplet(s.thumbColor);
    assert.ok(contrastRatio(thumb, triplet(s.trackColor.false)) >= 3);
    assert.ok(contrastRatio(thumb, triplet(s.trackColor.true)) >= 3);
  });
}

test("switchColors (dark) never falls back to the default white thumb", () => {
  assert.notEqual(switchColors(colors.dark).thumbColor, "rgb(255 255 255)");
});
