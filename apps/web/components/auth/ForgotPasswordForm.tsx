"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { Button, TextInput } from "@bsn/ui/web";
import { authErrorKey, fieldErrors, forgotPasswordSchema } from "@bsn/core";
import { getBrowserClient } from "../../lib/supabase/browser";
import { FormMessage, linkClass } from "./AuthCard";
import { useFocusFirstInvalid } from "../../lib/focus-invalid";
import { useAuthI18n } from "./useAuthI18n";
import { useHydrated } from "../../lib/use-hydrated";

export function ForgotPasswordForm() {
  const { t, validation, error: errorText } = useAuthI18n();
  const hydrated = useHydrated();
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  useFocusFirstInvalid(formRef, errors, formError);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    setBusy(true);
    const { error } = await getBrowserClient().auth.resetPasswordForEmail(parsed.data.email, {
      redirectTo: `${window.location.origin}/auth/confirm`,
    });
    setBusy(false);
    // Only surface rate-limit/network problems. Never reveal whether the email is registered.
    const key = error ? authErrorKey(error) : null;
    if (key === "rateLimited" || key === "network") return setFormError(errorText(key));
    setSent(true);
  }

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      noValidate
      className="flex flex-col gap-4"
      data-testid="forgot-form"
    >
      <p className="text-body text-muted">{t("forgotHint")}</p>
      {sent ? (
        <FormMessage kind="success" testID="forgot-sent">
          {t("forgotSent")}
        </FormMessage>
      ) : null}
      <TextInput
        testID="email"
        label={t("email")}
        value={email}
        onChangeText={setEmail}
        inputType="email"
        autoComplete="email"
        error={errors.email ? validation(errors.email) : undefined}
      />
      <div data-testid="form-error-slot">
        {formError ? (
          <FormMessage kind="error" testID="form-error">
            {formError}
          </FormMessage>
        ) : null}
      </div>
      <Button
        submit
        disabled={!hydrated}
        loading={busy}
        loadingLabel={t("sendResetLink")}
        testID="submit"
      >
        {t("sendResetLink")}
      </Button>
      <Link href="/sign-in" className={linkClass}>
        {t("backToSignIn")}
      </Link>
    </form>
  );
}
