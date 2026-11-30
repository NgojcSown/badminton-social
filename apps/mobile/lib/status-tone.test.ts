import assert from "node:assert/strict";
import test from "node:test";
import { tournamentTone } from "./status-tone.ts";

test("in-progress tournaments use the success tone like the other live status chips (R2-9)", () => {
  assert.equal(tournamentTone("in_progress"), "success");
  assert.equal(tournamentTone("registration_open"), "success");
});
