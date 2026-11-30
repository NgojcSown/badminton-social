import assert from "node:assert/strict";
import test from "node:test";
import {
  collapsedComposerLayout,
  courtHeroLayout,
  COURT_TITLE_MAX_FONT_SCALE,
  COMPOSER_PROMPT_MAX_FONT_SCALE,
  feedFabVisible,
  isLargeText,
  slotRowFade,
  slotRowWraps,
  COURT_DETAIL_TEXT_MAX_FONT_SCALE,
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
  assert.deepEqual(collapsedComposerLayout(1), {
    stacked: false,
    promptLines: 1,
    promptMaxFontScale: undefined,
  });
  assert.deepEqual(collapsedComposerLayout(1.353), {
    stacked: false,
    promptLines: 1,
    promptMaxFontScale: undefined,
  });
});

test("collapsed composer stacks a full-width, at most two-line prompt at accessibility sizes (LG-10, LG-12)", () => {
  // AX5 (~3.12x): side by side the prompt showed only "S…" (LG-10); left to wrap at full size it
  // grew to 602 pt and broke words mid-word (LG-12). Two lines at a capped scale stay compact.
  for (const scale of [LARGE_TEXT_SCALE, 3.12]) {
    assert.deepEqual(collapsedComposerLayout(scale), {
      stacked: true,
      promptLines: 2,
      promptMaxFontScale: COMPOSER_PROMPT_MAX_FONT_SCALE,
    });
  }
});

test("the capped prompt fits the longest placeholder word on one line of a 375 pt screen (LG-12)", () => {
  // body is 16 pt; prompt text width = 375 - 2 x 16 page - 2 x 12 card - 2 x 16 pill padding = 287 pt.
  // "badminton" (9 letters) at ~0.6 em per letter must fit, or iOS breaks it mid-word.
  const fontSize = 16 * COMPOSER_PROMPT_MAX_FONT_SCALE;
  assert.ok(9 * 0.6 * fontSize <= 287);
  // Two lines (line height 24 pt) + pill padding stay a small part of an 844 pt screen.
  assert.ok(2 * 24 * COMPOSER_PROMPT_MAX_FONT_SCALE + 16 <= 844 / 6);
});

test("court hero keeps both chips visible at every size: in the hero by default, in the sheet at large text", () => {
  assert.deepEqual(courtHeroLayout(1), { chipsInHero: true, chipsInSheet: false });
  assert.deepEqual(courtHeroLayout(1.353), { chipsInHero: true, chipsInSheet: false });
  assert.deepEqual(courtHeroLayout(LARGE_TEXT_SCALE), { chipsInHero: false, chipsInSheet: true });
  assert.deepEqual(courtHeroLayout(3.12), { chipsInHero: false, chipsInSheet: true });
});

test("court title is capped at the card scale so the first screen keeps address, chips and Call (R3-1)", () => {
  assert.equal(COURT_TITLE_MAX_FONT_SCALE, 1.6);
  // A 5-line title at the uncapped 3.12x leaves no room; at 1.6x the 28 pt title is 45 pt a line.
  assert.ok(COURT_TITLE_MAX_FONT_SCALE < 3.12);
  assert.ok(COURT_TITLE_MAX_FONT_SCALE <= LARGE_TEXT_SCALE);
});

test("slot row fade is hidden at large text (R3-4)", () => {
  assert.equal(slotRowFade(1), true);
  assert.equal(slotRowFade(1.353), true);
  assert.equal(slotRowFade(LARGE_TEXT_SCALE), false);
});

test("slot rows wrap at large text so no chip is cut (R4-5)", () => {
  assert.equal(slotRowWraps(1.353), false);
  assert.equal(slotRowWraps(LARGE_TEXT_SCALE), true);
});

test("court address and count are capped no higher than the title (R4-1)", () => {
  assert.ok(COURT_DETAIL_TEXT_MAX_FONT_SCALE <= COURT_TITLE_MAX_FONT_SCALE);
});
