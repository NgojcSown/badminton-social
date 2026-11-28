import assert from "node:assert/strict";
import { test } from "node:test";
import { applyMarkAllRead } from "./mark-all-read.ts";

const rows = [
  { id: "a", read_at: null },
  { id: "b", read_at: "2026-01-01T00:00:00.000Z" },
];

test("success fills read_at on unread rows and keeps existing timestamps", async () => {
  const out = await applyMarkAllRead(
    rows,
    async () => true,
    () => "NOW",
  );
  assert.deepEqual(out, [
    { id: "a", read_at: "NOW" },
    { id: "b", read_at: "2026-01-01T00:00:00.000Z" },
  ]);
  assert.equal(rows[0]?.read_at, null, "input is not mutated");
});

test("failure leaves the list untouched", async () => {
  assert.equal(await applyMarkAllRead(rows, async () => false), null);
});
