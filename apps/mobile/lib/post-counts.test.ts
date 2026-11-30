import assert from "node:assert/strict";
import { test } from "node:test";
import { postCountsLine } from "./post-counts.ts";

const en = (key: string, o: { count: number }) =>
  ({
    likes: "{n} likes",
    likesOne: "{n} like",
    comments: "{n} comments",
    commentsOne: "{n} comment",
  })[key]!.replace("{n}", String(o.count));

test("counts line joins likes and comments with a middle dot", () => {
  assert.equal(postCountsLine(en, 3, 2), "3 likes · 2 comments");
});

test("singular at exactly 1, plural at 0", () => {
  assert.equal(postCountsLine(en, 1, 1), "1 like · 1 comment");
  assert.equal(postCountsLine(en, 0, 0), "0 likes · 0 comments");
});
