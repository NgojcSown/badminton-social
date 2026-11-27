import { describe, expect, it } from "vitest";
import {
  authErrorKey,
  fieldErrors,
  forgotPasswordSchema,
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
} from "./auth";

const valid = { displayName: "An", email: "an@test.local", password: "12345678", locale: "vi" };

describe("auth schemas", () => {
  it("accepts a valid sign-up and trims the email", () => {
    const r = signUpSchema.safeParse({ ...valid, email: "  an@test.local " });
    expect(r.success && r.data.email).toBe("an@test.local");
  });

  it("rejects a 7 character password", () => {
    const r = signUpSchema.safeParse({ ...valid, password: "1234567" });
    expect(r.success).toBe(false);
    if (!r.success) expect(fieldErrors(r.error)).toEqual({ password: "passwordTooShort" });
  });

  it("reports one message per field", () => {
    const r = signUpSchema.safeParse({
      displayName: "",
      email: "nope",
      password: "",
      locale: "vi",
    });
    if (r.success) throw new Error("expected failure");
    expect(fieldErrors(r.error)).toEqual({
      displayName: "displayNameTooShort",
      email: "emailInvalid",
      password: "passwordRequired",
    });
  });

  it("rejects an unknown locale", () => {
    expect(signUpSchema.safeParse({ ...valid, locale: "fr" }).success).toBe(false);
  });

  it("sign-in only needs a non-empty password", () => {
    expect(signInSchema.safeParse({ email: "a@b.co", password: "x" }).success).toBe(true);
    expect(signInSchema.safeParse({ email: "a@b.co", password: "" }).success).toBe(false);
  });

  it("forgot password validates the email", () => {
    expect(forgotPasswordSchema.safeParse({ email: "bad" }).success).toBe(false);
  });

  it("reset requires matching passwords", () => {
    const r = resetPasswordSchema.safeParse({ password: "12345678", confirmPassword: "1234567x" });
    if (r.success) throw new Error("expected failure");
    expect(fieldErrors(r.error)).toEqual({ confirmPassword: "passwordMismatch" });
  });
});

describe("authErrorKey", () => {
  it("maps Supabase codes", () => {
    expect(authErrorKey({ code: "invalid_credentials" })).toBe("invalidCredentials");
    expect(authErrorKey({ code: "email_not_confirmed" })).toBe("emailNotConfirmed");
    expect(authErrorKey({ code: "weak_password" })).toBe("weakPassword");
    expect(authErrorKey({ status: 429 })).toBe("rateLimited");
    expect(authErrorKey({ name: "AuthRetryableFetchError", status: 0 })).toBe("network");
    expect(authErrorKey({ code: "whatever" })).toBe("generic");
    expect(authErrorKey(null)).toBe("generic");
  });
});
