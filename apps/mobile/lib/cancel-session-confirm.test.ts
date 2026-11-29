import assert from "node:assert/strict";
import { test } from "node:test";
import { cancelSessionConfirm } from "./cancel-session-confirm.ts";

const t = (key: string, opts?: Record<string, unknown>) =>
  opts?.name ? `${key}(${String(opts.name)})` : key;

test("asks before cancelling: title names the session, Keep first, destructive Cancel second", () => {
  let cancelled = 0;
  const c = cancelSessionConfirm(t, "Doubles Thursday", () => cancelled++);
  assert.equal(c.title, "cancelSession.title(Doubles Thursday)");
  assert.equal(c.message, "cancelSession.description");
  assert.deepEqual(
    c.buttons.map((b) => [b.text, b.style]),
    [
      ["cancelSession.keep", "cancel"],
      ["cancelSession.confirm", "destructive"],
    ],
  );
  assert.equal(cancelled, 0, "building the alert does not cancel");
  c.buttons[0]?.onPress?.();
  assert.equal(cancelled, 0, "Keep does not cancel");
  c.buttons[1]?.onPress?.();
  assert.equal(cancelled, 1, "only the destructive button cancels");
});
