import assert from "node:assert/strict";
import { test } from "node:test";
import { authScreenScrollProps } from "./auth-screen-scroll.ts";

test("auth scroll view insets its content by the safe area so the heading clears the header (M-2)", () => {
  // RN's default is "never": the heading starts at y=0 under the iOS 26 navigation header
  // (sign-in, sign-up, forgot password) or under the status bar (reset password, confirm).
  assert.equal(authScreenScrollProps.contentInsetAdjustmentBehavior, "automatic");
});

test("auth scroll view keeps taps on buttons while the keyboard is open", () => {
  assert.equal(authScreenScrollProps.keyboardShouldPersistTaps, "handled");
});
