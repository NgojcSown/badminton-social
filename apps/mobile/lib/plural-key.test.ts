import assert from "node:assert/strict";
import { test } from "node:test";
import { countKey } from "./plural-key.ts";

test("singular only at 1", () => {
  assert.equal(countKey(1, "comments", "commentsOne"), "commentsOne");
  assert.equal(countKey(0, "comments", "commentsOne"), "comments");
  assert.equal(countKey(2, "comments", "commentsOne"), "comments");
});
