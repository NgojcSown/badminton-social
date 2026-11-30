import assert from "node:assert/strict";
import { test } from "node:test";
import {
  isFinalOutcome,
  outcomeMessageKey,
  parsePaymentReturn,
  refundsByBooking,
  resolvePaymentOutcome,
  slotReleased,
  webBaseUrl,
} from "./payment-return.ts";

const ID = "0a1b2c3d-1111-4222-8333-444455556666";

test("webBaseUrl: explicit env wins, else the Metro host on port 3000, else loopback", () => {
  assert.equal(webBaseUrl("http://192.168.1.5:3200/", "10.0.0.2:8082"), "http://192.168.1.5:3200");
  assert.equal(webBaseUrl(undefined, "192.168.1.23:8082"), "http://192.168.1.23:3000");
  assert.equal(webBaseUrl("  ", "127.0.0.1:8082"), "http://127.0.0.1:3000");
  assert.equal(webBaseUrl(undefined, null), "http://127.0.0.1:3000");
});

test("parsePaymentReturn reads payment and status from the deep link", () => {
  assert.deepEqual(
    parsePaymentReturn(`exp://127.0.0.1:8082/--/pay/result?payment=${ID}&status=succeeded`),
    {
      paymentId: ID,
      status: "succeeded",
    },
  );
  assert.deepEqual(parsePaymentReturn(`badminton-social://pay/result?payment=${ID}&status=bogus`), {
    paymentId: ID,
    status: null,
  });
});

test("parsePaymentReturn rejects links without a valid payment id", () => {
  assert.equal(parsePaymentReturn(null), null);
  assert.equal(parsePaymentReturn("badminton-social://pay/result"), null);
  assert.equal(
    parsePaymentReturn("badminton-social://pay/result?payment=nope&status=failed"),
    null,
  );
  assert.equal(parsePaymentReturn("badminton-social://pay/result?payment=%E0%A4%A"), null);
});

test("resolvePaymentOutcome trusts the database over the link", () => {
  assert.equal(resolvePaymentOutcome({ status: "failed" }, "succeeded"), "failed");
  assert.equal(resolvePaymentOutcome({ status: "pending" }, "succeeded"), "pending");
  assert.equal(resolvePaymentOutcome(null, "cancelled"), "unknown");
  assert.equal(resolvePaymentOutcome(null, "succeeded"), "unknown");
  assert.equal(resolvePaymentOutcome(undefined, "succeeded"), "unknown");
  assert.equal(resolvePaymentOutcome(null, null), "unknown");
  assert.equal(resolvePaymentOutcome({ status: "weird" }, "succeeded"), "unknown");
});

test("outcome message keys, finality and slot release follow ITA-37 rules", () => {
  assert.equal(outcomeMessageKey("succeeded"), "pay.resultSucceeded");
  assert.equal(outcomeMessageKey("failed"), "pay.resultFailed");
  assert.equal(outcomeMessageKey("cancelled"), "pay.resultCancelled");
  assert.equal(outcomeMessageKey("refunded"), "pay.resultRefunded");
  assert.equal(outcomeMessageKey("pending"), "pay.resultPending");
  assert.equal(outcomeMessageKey("unknown"), "pay.resultPending");
  assert.equal(isFinalOutcome("pending"), false);
  assert.equal(isFinalOutcome("unknown"), false);
  assert.equal(isFinalOutcome("succeeded"), true);
  assert.equal(slotReleased("failed"), true);
  assert.equal(slotReleased("cancelled"), true);
  assert.equal(slotReleased("succeeded"), false);
});

test("refundsByBooking keeps refunded payments only, latest per booking", () => {
  const m = refundsByBooking([
    {
      booking_id: "a",
      status: "refunded",
      refund_amount_vnd: 60000,
      refunded_at: "2026-11-28T10:00:00Z",
    },
    {
      booking_id: "a",
      status: "refunded",
      refund_amount_vnd: 90000,
      refunded_at: "2026-11-28T11:00:00Z",
    },
    { booking_id: "b", status: "succeeded", refund_amount_vnd: 0, refunded_at: null },
    { booking_id: "c", status: "failed", refund_amount_vnd: 0, refunded_at: null },
  ]);
  assert.deepEqual([...m], [["a", 90000]]);
});
