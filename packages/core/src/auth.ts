import { z } from "zod";

export const PASSWORD_MIN_LENGTH = 8;
export const LOCALE_VALUES = ["vi", "en"] as const;

/**
 * Validation messages are i18n keys under `auth:validation.*`; the apps translate them.
 * Shared by web and mobile so both enforce the same rules.
 */
const emailSchema = z
  .string()
  .trim()
  .min(1, { message: "emailRequired" })
  .pipe(z.email({ message: "emailInvalid" }));

const passwordSchema = z
  .string()
  .min(1, { message: "passwordRequired" })
  .min(PASSWORD_MIN_LENGTH, { message: "passwordTooShort" });

export const signUpSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, { message: "displayNameTooShort" })
    .max(50, { message: "displayNameTooLong" }),
  email: emailSchema,
  password: passwordSchema,
  locale: z.enum(LOCALE_VALUES),
});

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, { message: "passwordRequired" }),
});

export const forgotPasswordSchema = z.object({ email: emailSchema });

export const resetPasswordSchema = z
  .object({ password: passwordSchema, confirmPassword: z.string() })
  .refine((v) => v.password === v.confirmPassword, {
    message: "passwordMismatch",
    path: ["confirmPassword"],
  });

export type SignUpInput = z.infer<typeof signUpSchema>;
export type SignInInput = z.infer<typeof signInSchema>;

/** First error message per field, or `{}` when the input is valid. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}

export type AuthErrorKey =
  | "invalidCredentials"
  | "emailNotConfirmed"
  | "emailTaken"
  | "weakPassword"
  | "rateLimited"
  | "sessionExpired"
  | "network"
  | "generic";

/** Maps a Supabase auth error to a translatable key (`auth:errors.<key>`). */
export function authErrorKey(
  error: { code?: string; status?: number; message?: string; name?: string } | null | undefined,
): AuthErrorKey {
  if (!error) return "generic";
  switch (error.code) {
    case "invalid_credentials":
      return "invalidCredentials";
    case "email_not_confirmed":
      return "emailNotConfirmed";
    case "user_already_exists":
    case "email_exists":
      return "emailTaken";
    case "weak_password":
    case "same_password":
      return "weakPassword";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "rateLimited";
    case "otp_expired":
    case "flow_state_expired":
    case "flow_state_not_found":
    case "session_expired":
    case "session_not_found":
    case "bad_jwt":
      return "sessionExpired";
  }
  if (error.status === 429) return "rateLimited";
  if (error.name === "AuthRetryableFetchError" || error.status === 0) return "network";
  return "generic";
}
