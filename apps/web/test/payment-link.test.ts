import { describe, expect, it } from "vitest";
import { isAllowedReturnTo, paymentDeepLink } from "../lib/payment-link";
import { webhookSecret } from "../lib/payment-server";

const ID = "0a0a0000-0000-4000-8000-000000000001";

describe("paymentDeepLink", () => {
  it("accepts the dev-build and Expo Go targets and appends payment + status", () => {
    expect(paymentDeepLink("badminton-social://pay/result", ID, "succeeded")).toBe(
      `badminton-social://pay/result?payment=${ID}&status=succeeded`,
    );
    expect(paymentDeepLink("exp://192.168.1.5:8081/--/pay/result", ID, "failed")).toBe(
      `exp://192.168.1.5:8081/--/pay/result?payment=${ID}&status=failed`,
    );
  });
  it.each([
    "exp://evil.com/--/pay/result",
    "exp://127.0.0.1:8081/--/auth/confirm",
    "evil://pay/result",
    "https://evil.com/pay/result",
    "badminton-social://pay/result?x=1",
    "badminton-social://pay/result#frag",
    "badminton-social://auth/confirm",
    "not a url",
    "",
    null,
  ])("rejects %s", (to) => {
    expect(isAllowedReturnTo(to)).toBe(false);
    expect(paymentDeepLink(to, ID, "succeeded")).toBeNull();
  });
  it("rejects a bad payment id or status", () => {
    expect(paymentDeepLink("badminton-social://pay/result", "x", "succeeded")).toBeNull();
    expect(paymentDeepLink("badminton-social://pay/result", ID, "paid")).toBeNull();
  });
});

describe("webhookSecret", () => {
  it("uses the env secret, else the dev secret only against a local stack", () => {
    expect(webhookSecret({ PAYMENT_WEBHOOK_SECRET: "s3cret-value" })).toBe("s3cret-value");
    expect(webhookSecret({ NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321" })).toBeTruthy();
    expect(webhookSecret({ NEXT_PUBLIC_SUPABASE_URL: "https://abc.supabase.co" })).toBeNull();
    expect(webhookSecret({})).toBeNull();
  });
});
