import assert from "node:assert/strict";
import test from "node:test";
import {
  collapsedComposerLayout,
  feedFabVisible,
  isLargeText,
  LARGE_TEXT_SCALE,
} from "./large-text.ts";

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

test("collapsed composer keeps one row with a one-line prompt up to xxxL", () => {
  assert.deepEqual(collapsedComposerLayout(1), { stacked: false, promptLines: 1 });
  assert.deepEqual(collapsedComposerLayout(1.353), { stacked: false, promptLines: 1 });
});

test("collapsed composer stacks Post under a wrapping prompt at accessibility sizes (LG-10)", () => {
  // AX5 (~3.12x): side by side the prompt shrank to ~130 pt and showed only "S…".
  assert.deepEqual(collapsedComposerLayout(LARGE_TEXT_SCALE), {
    stacked: true,
    promptLines: undefined,
  });
  assert.deepEqual(collapsedComposerLayout(3.12), { stacked: true, promptLines: undefined });
});
