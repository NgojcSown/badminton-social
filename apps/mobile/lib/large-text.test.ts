import assert from "node:assert/strict";
import test from "node:test";
import { feedFabVisible, isLargeText, LARGE_TEXT_SCALE } from "./large-text.ts";

test("isLargeText is off up to the largest standard size (xxxL, ~1.35x)", () => {
  assert.equal(isLargeText(1), false);
  assert.equal(isLargeText(1.353), false);
});

test("isLargeText is on from the first accessibility size (AX1, ~1.65x) to AX5", () => {
  assert.equal(isLargeText(LARGE_TEXT_SCALE), true);
  assert.equal(isLargeText(1.647), true);
  assert.equal(isLargeText(3.12), true);
});

test("feedFabVisible hides the FAB while any part of the composer is on screen", () => {
  // Composer bottom (incl. the Post button) at 700 pt in list content.
  assert.equal(feedFabVisible(0, 700), false);
  assert.equal(feedFabVisible(699, 700), false);
  assert.equal(feedFabVisible(700, 700), true);
  assert.equal(feedFabVisible(1500, 700), true);
});

test("feedFabVisible stays hidden until the composer has been measured", () => {
  assert.equal(feedFabVisible(1500, 0), false);
});
