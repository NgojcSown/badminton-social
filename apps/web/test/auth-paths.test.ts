import { describe, expect, it } from "vitest";
import { isGuestOnlyPath, isPublicPath, safeNext } from "../lib/auth-paths";

describe("isPublicPath", () => {
  it.each([
    "/sign-in",
    "/sign-up",
    "/forgot-password",
    "/reset-password",
    "/auth/confirm",
    "/dev/ui",
    "/pay/checkout",
    "/pay/return",
  ])("%s is public", (p) => expect(isPublicPath(p)).toBe(true));
  it.each(["/", "/feed", "/courts", "/profile", "/sign-in-evil", "/authors", "/payments"])(
    "%s is protected",
    (p) => expect(isPublicPath(p)).toBe(false),
  );
});

describe("isGuestOnlyPath", () => {
  it("only auth entry pages are guest-only (reset needs a session)", () => {
    expect(isGuestOnlyPath("/sign-in")).toBe(true);
    expect(isGuestOnlyPath("/reset-password")).toBe(false);
    expect(isGuestOnlyPath("/feed")).toBe(false);
  });
});

describe("safeNext", () => {
  it("keeps same-origin paths", () => {
    expect(safeNext("/courts?x=1")).toBe("/courts?x=1");
  });
  it.each([null, undefined, "", "courts", "//evil.com", "https://evil.com", "/\\evil.com"])(
    "falls back for %s",
    (v) => expect(safeNext(v)).toBe("/feed"),
  );
});
