import assert from "node:assert/strict";
import { test } from "node:test";
import { pinFromFields, pinToFields, roundCoord } from "./pin-location.ts";

test("rounds to 6 decimals", () => {
  assert.equal(roundCoord(21.0285123456789), 21.028512);
});

test("fields round-trip a pin", () => {
  assert.deepEqual(pinToFields({ lat: 21.0285123456, lng: 105.8542 }), {
    lat: "21.028512",
    lng: "105.8542",
  });
  assert.deepEqual(pinFromFields("21.028512", "105.8542"), { lat: 21.028512, lng: 105.8542 });
});

test("blank, non-numeric or out-of-range fields give no pin", () => {
  assert.equal(pinFromFields("", "105"), null);
  assert.equal(pinFromFields("abc", "105"), null);
  assert.equal(pinFromFields("91", "105"), null);
  assert.equal(pinFromFields("21", "181"), null);
});
