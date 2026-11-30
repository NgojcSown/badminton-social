import assert from "node:assert/strict";
import test from "node:test";
import { COURT_HERO_HEIGHT, courtHeaderPinned, stickyBarStacked } from "./court-header.ts";

test("courtHeaderPinned stays hidden while the hero buttons are still on screen", () => {
  assert.equal(courtHeaderPinned(0, 59), false);
  assert.equal(courtHeaderPinned(COURT_HERO_HEIGHT - 59 - 45, 59), false);
});

test("courtHeaderPinned shows once the hero scrolls under the pinned bar", () => {
  assert.equal(courtHeaderPinned(COURT_HERO_HEIGHT - 59 - 44, 59), true);
  assert.equal(courtHeaderPinned(800, 59), true);
});

test("courtHeaderPinned follows the safe-area inset", () => {
  // A taller status bar pins earlier.
  assert.equal(courtHeaderPinned(120, 20), false);
  assert.equal(courtHeaderPinned(120, 70), true);
});

test("stickyBarStacked stacks the price above Book only above 1.5x", () => {
  assert.equal(stickyBarStacked(1), false);
  assert.equal(stickyBarStacked(1.5), false);
  assert.equal(stickyBarStacked(2.3), true);
});
