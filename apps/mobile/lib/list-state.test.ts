import assert from "node:assert/strict";
import { test } from "node:test";
import { listState } from "./list-state.ts";

test("loading until the first fetch resolves", () => {
  assert.equal(listState(null), "loading");
});

test("empty only after a loaded result with 0 rows", () => {
  assert.equal(listState([]), "empty");
});

test("rows show the list", () => {
  assert.equal(listState([1]), "list");
  assert.equal(listState([1, 2]), "list");
});
