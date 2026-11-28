import assert from "node:assert/strict";
import { test } from "node:test";
import { chartBars, formatDelta, matchesLeft } from "./ratings-format.ts";

test("formatDelta signs positives and zero", () => {
  assert.equal(formatDelta(12), "+12");
  assert.equal(formatDelta(0), "+0");
  assert.equal(formatDelta(-8), "-8");
});

test("matchesLeft counts down to the 5-match threshold and stops at 0", () => {
  assert.equal(matchesLeft(2, 5), 3);
  assert.equal(matchesLeft(5, 5), 0);
  assert.equal(matchesLeft(9, 5), 0);
});

test("chartBars scales to 0.1..1 and handles empty and flat history", () => {
  assert.deepEqual(chartBars([]), []);
  const bars = chartBars([1500, 1600, 1550]);
  assert.equal(bars[0], 0.1);
  assert.equal(bars[1], 1);
  assert.ok(Math.abs(bars[2]! - 0.55) < 1e-9);
  assert.deepEqual(chartBars([1500, 1500]), [0.1, 0.1]);
});
