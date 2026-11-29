"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { Button, TextInput } from "@bsn/ui/web";
import { authErrorKey, fetchProfileLocale, fieldErrors, signInSchema } from "@bsn/core";
import { LOCALE_COOKIE } from "@bsn/i18n";
import { safeNext } from "../../lib/auth-paths";
import { getBrowserClient } from "../../lib/supabase/browser";
import { FormMessage, linkClass } from "./AuthCard";
import { useFocusFirstInvalid } from "../../lib/focus-invalid";
import { useAuthI18n } from "./useAuthI18n";
import { useHydrated } from "../../lib/use-hydrated";

const ONE_YEAR = 60 * 60 * 24 * 365;

export function SignInForm({ next, initialError }: { next?: string; initialError?: "confirm" }) {
  const { t, validation, error: errorText } = useAuthI18n();
  const hydrated = useHydrated();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(
    initialError === "confirm" ? t("confirmFailed") : null,
  );
  const [busy, setBusy] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  useFocusFirstInvalid(formRef, errors, formError);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const parsed = signInSchema.safeParse({ email, password });
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    setBusy(true);
    const supabase = getBrowserClient();
    const { error } = await supabase.auth.signInWithPassword(parsed.data);
    if (error) {
      setBusy(false);
      return setFormError(errorText(authErrorKey(error)));
    }
    // Apply the account's saved language, then continue to where the user was heading.
    const locale = await fetchProfileLocale(supabase);
    if (locale)
      document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
    router.replace(safeNext(next));
    router.refresh();
  }

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      noValidate
      className="flex flex-col gap-4"
      data-testid="sign-in-form"
    >
      <TextInput
        testID="email"
        label={t("email")}
        value={email}
        onChangeText={setEmail}
        inputType="email"
        autoComplete="email"
        error={errors.email ? validation(errors.email) : undefined}
      />
      <TextInput
        testID="password"
        label={t("password")}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="current-password"
        error={errors.password ? validation(errors.password) : undefined}
      />
      <div data-testid="form-error-slot">
        {formError ? (
          <FormMessage kind="error" testID="form-error">
            {formError}
          </FormMessage>
        ) : null}
      </div>
      <Button submit disabled={!hydrated} loading={busy} loadingLabel={t("signIn")} testID="submit">
        {t("signIn")}
      </Button>
      <div className="flex flex-col gap-2">
        <Link href="/forgot-password" className={linkClass}>
          {t("forgotPassword")}
        </Link>
        <p className="text-body">
          {t("noAccount")}{" "}
          <Link href="/sign-up" className={linkClass}>
            {t("signUp")}
          </Link>
        </p>
      </div>
    </form>
  );
}
