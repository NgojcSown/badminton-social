import assert from "node:assert/strict";
import { test } from "node:test";
import { formatStartsOn } from "./tournament-format.ts";

test("date-only values are not shown as ISO", () => {
  for (const locale of ["vi", "en"] as const) {
    const out = formatStartsOn("2026-12-08", locale);
    assert.ok(!out.includes("2026-12-08"), out);
    assert.ok(out.includes("2026") && out.includes("8"), out);
  }
});

test("the day does not shift with the host zone", () => {
  assert.ok(formatStartsOn("2026-12-31", "en").includes("31"));
  assert.ok(formatStartsOn("2026-01-01", "vi").includes("1"));
});
