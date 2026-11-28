import { describe, expect, it } from "vitest";
import {
  MockPaymentProvider,
  checkoutUrl,
  csvField,
  depositAmount,
  paymentAmount,
  reconciliationCsv,
  reconciliationTotals,
  signWebhookBody,
  type ReconciliationRow,
} from "./payments";

const provider = new MockPaymentProvider("test-secret-0001");
const event = { eventId: "evt-12345678", providerRef: "mock_abc", type: "succeeded" } as const;

describe("MockPaymentProvider", () => {
  it("createPayment derives the ref and the checkout URL from the payment id", async () => {
    const r = await provider.createPayment({
      paymentId: "p-1",
      amountVnd: 70_000,
      description: "x",
      checkoutBaseUrl: "http://localhost:3000/",
      returnTo: "badminton-social://pay/result",
    });
    expect(r.providerRef).toBe("mock_p-1");
    expect(r.checkoutUrl).toBe(
      "http://localhost:3000/pay/checkout?payment=p-1&to=badminton-social%3A%2F%2Fpay%2Fresult",
    );
    expect(checkoutUrl("http://h", "p-2")).toBe("http://h/pay/checkout?payment=p-2");
  });

  it("verifies a correctly signed webhook", async () => {
    const { body, signature } = await provider.signEvent(event);
    expect(await provider.verifyWebhook(body, signature)).toEqual(event);
    expect(await provider.verifyWebhook(body, signature.toUpperCase())).toEqual(event);
  });

  it("rejects a missing, wrong or foreign signature", async () => {
    const { body, signature } = await provider.signEvent(event);
    expect(await provider.verifyWebhook(body, null)).toBeNull();
    expect(await provider.verifyWebhook(body, "")).toBeNull();
    expect(await provider.verifyWebhook(body, signature.replace(/.$/, "0x"))).toBeNull();
    const other = await signWebhookBody("another-secret-9999", body);
    expect(await provider.verifyWebhook(body, other)).toBeNull();
  });

  it("rejects a tampered body", async () => {
    const { body, signature } = await provider.signEvent(event);
    expect(await provider.verifyWebhook(body.replace("succeeded", "failed"), signature)).toBeNull();
  });

  it("rejects a signed body that is not a valid event", async () => {
    for (const body of [
      "not json",
      "[]",
      '{"type":"succeeded"}',
      '{"event_id":"evt-12345678","provider_ref":"m","type":"paid"}',
    ]) {
      expect(
        await provider.verifyWebhook(body, await signWebhookBody("test-secret-0001", body)),
      ).toBeNull();
    }
  });

  it("refund echoes the amount with a mock reference", async () => {
    expect(
      await provider.refund({ providerRef: "mock_abc", amountVnd: 5000, reason: "x" }),
    ).toEqual({
      refundRef: "mockrf_mock_abc",
      amountVnd: 5000,
    });
  });

  it("matches a published HMAC-SHA256 test vector (same scheme as the Edge Function)", async () => {
    // RFC 4231 case 2: key "Jefe", data "what do ya want for nothing?"
    expect(await signWebhookBody("Jefe", "what do ya want for nothing?")).toBe(
      "5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843",
    );
  });
});

describe("amounts", () => {
  it("deposit is 30% rounded, full is the price", () => {
    expect(depositAmount(70_000)).toBe(21_000);
    expect(depositAmount(35_001)).toBe(10_500);
    expect(paymentAmount(120_000, "full")).toBe(120_000);
    expect(paymentAmount(120_000, "deposit")).toBe(36_000);
  });
});

const row = (o: Partial<ReconciliationRow>): ReconciliationRow => ({
  payment_id: "p",
  created_at: "2026-12-01T00:00:00Z",
  court_id: "c",
  court_name: "Sân A",
  booking_id: "b",
  unit_name: "Sân 1",
  starts_at: "2026-12-02T11:00:00Z",
  player_name: "Lan",
  type: "full",
  status: "succeeded",
  amount_vnd: 70_000,
  refund_amount_vnd: 0,
  net_vnd: 70_000,
  ...o,
});

describe("reconciliation CSV", () => {
  it("writes a BOM, header, CRLF rows and quotes fields with commas", () => {
    const csv = reconciliationCsv([row({ court_name: 'Sân "A", Hà Nội' })]);
    expect(csv.startsWith("﻿created_at,court,unit")).toBe(true);
    expect(csv).toContain('"Sân ""A"", Hà Nội"');
    expect(csv.split("\r\n")).toHaveLength(3);
  });
  it("neutralises spreadsheet formulas and handles nulls", () => {
    expect(csvField("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    expect(csvField("-1+1")).toBe("'-1+1");
    expect(csvField(-5)).toBe("-5");
    expect(csvField(null)).toBe("");
  });
  it("totals: net counts succeeded in full and refunded minus the refund", () => {
    const t = reconciliationTotals([
      row({}),
      row({ status: "refunded", refund_amount_vnd: 70_000, net_vnd: 0 }),
      row({ status: "refunded", amount_vnd: 100_000, refund_amount_vnd: 30_000, net_vnd: 70_000 }),
      row({ status: "failed", net_vnd: 0 }),
    ]);
    expect(t).toEqual({ count: 4, amount: 240_000, refunded: 100_000, net: 140_000 });
  });
});
