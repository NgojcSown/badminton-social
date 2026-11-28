import assert from "node:assert/strict";
import test from "node:test";
import { badgeText, emitUnreadChanged, labelWithCount, onUnreadChanged } from "./nav-badge.ts";

test("badgeText is empty for zero or negative", () => {
  assert.equal(badgeText(0), "");
  assert.equal(badgeText(-2), "");
});

test("badgeText shows the count up to 9 and 9+ beyond", () => {
  assert.equal(badgeText(1), "1");
  assert.equal(badgeText(9), "9");
  assert.equal(badgeText(10), "9+");
  assert.equal(badgeText(250), "9+");
});

test("labelWithCount appends the unread count only when there is one", () => {
  assert.equal(labelWithCount("Thông báo", 3, "chưa đọc"), "Thông báo, 3 chưa đọc");
  assert.equal(labelWithCount("Thông báo", 0, "chưa đọc"), "Thông báo");
});

test("emitUnreadChanged notifies listeners until they unsubscribe", () => {
  let calls = 0;
  const off = onUnreadChanged(() => calls++);
  emitUnreadChanged();
  off();
  emitUnreadChanged();
  assert.equal(calls, 1);
});
