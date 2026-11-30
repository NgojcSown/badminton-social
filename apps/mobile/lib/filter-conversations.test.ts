import assert from "node:assert/strict";
import { test } from "node:test";
import { filterConversations } from "./filter-conversations.ts";

const rows = [
  { id: 1, other_name: "Linh Tran", last_body: "See you at the court" },
  { id: 2, other_name: "Minh", last_body: "Thanks for the game" },
  { id: 3, other_name: null, last_body: null },
];
const ids = (r: { id: number }[]) => r.map((x) => x.id);

test("empty or blank query returns all rows", () => {
  assert.deepEqual(ids(filterConversations(rows, "")), [1, 2, 3]);
  assert.deepEqual(ids(filterConversations(rows, "   ")), [1, 2, 3]);
});

test("matches on the name", () => {
  assert.deepEqual(ids(filterConversations(rows, "linh")), [1]);
});

test("matches on the last message only", () => {
  assert.deepEqual(ids(filterConversations(rows, "thanks")), [2]);
});

test("case-insensitive and trimmed", () => {
  assert.deepEqual(ids(filterConversations(rows, "  MINH ")), [2]);
});

test("null name or body does not throw or match", () => {
  assert.deepEqual(ids(filterConversations(rows, "null")), []);
  assert.deepEqual(
    ids(filterConversations([{ id: 4, other_name: "Ann", last_body: null }], "ann")),
    [4],
  );
});

test("no match returns []", () => {
  assert.deepEqual(filterConversations(rows, "zzz"), []);
});
