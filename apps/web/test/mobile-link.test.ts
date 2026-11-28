import { describe, expect, it } from "vitest";
import { mobileDeepLink } from "../lib/mobile-link";

describe("mobileDeepLink", () => {
  it("accepts the dev-build and Expo Go targets", () => {
    expect(mobileDeepLink("badminton-social://auth/confirm", "abc", "signup")).toBe(
      "badminton-social://auth/confirm?token_hash=abc&type=signup",
    );
    expect(mobileDeepLink("exp://127.0.0.1:8081/--/auth/confirm", "abc", "recovery")).toBe(
      "exp://127.0.0.1:8081/--/auth/confirm?token_hash=abc&type=recovery",
    );
    expect(mobileDeepLink("exp://192.168.1.5:8081/--/auth/confirm", "a", "signup")).not.toBeNull();
  });
  it.each([
    "exp://evil.com/--/auth/confirm",
    "exp://127.0.0.1:8081/--/other",
    "evil://auth/confirm",
    "https://evil.com/",
    "badminton-social://auth/confirm?x=1",
    "not a url",
  ])("rejects %s", (r) => expect(mobileDeepLink(r, "abc", "signup")).toBeNull());
  it("rejects bad type or missing token", () => {
    expect(mobileDeepLink("badminton-social://auth/confirm", "abc", "magic")).toBeNull();
    expect(mobileDeepLink("badminton-social://auth/confirm", null, "signup")).toBeNull();
  });
});
