"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { Button, TextInput } from "@bsn/ui/web";
import { authErrorKey, fieldErrors, signUpSchema } from "@bsn/core";
import { LOCALES, isLocale, type Locale } from "@bsn/i18n";
import { getBrowserClient } from "../../lib/supabase/browser";
import { FormMessage, linkClass } from "./AuthCard";
import { useFocusFirstInvalid } from "../../lib/focus-invalid";
import { useAuthI18n } from "./useAuthI18n";
import { useHydrated } from "../../lib/use-hydrated";

export function SignUpForm() {
  const { t, i18n, validation, error: errorText } = useAuthI18n();
  const hydrated = useHydrated();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  // Prefilled from the current UI language; the user may change it.
  const [locale, setLocale] = useState<Locale>(isLocale(i18n.language) ? i18n.language : "vi");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  useFocusFirstInvalid(formRef, errors, formError);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [resent, setResent] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const parsed = signUpSchema.safeParse({ displayName, email, password, locale });
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    setBusy(true);
    const { error } = await getBrowserClient().auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        data: { display_name: parsed.data.displayName, locale: parsed.data.locale },
        emailRedirectTo: `${window.location.origin}/auth/confirm`,
      },
    });
    setBusy(false);
    if (error) return setFormError(errorText(authErrorKey(error)));
    // Same screen whether or not the email was already registered (no account enumeration).
    setSentTo(parsed.data.email);
  }

  async function resend() {
    if (!sentTo) return;
    const { error } = await getBrowserClient().auth.resend({
      type: "signup",
      email: sentTo,
      options: { emailRedirectTo: `${window.location.origin}/auth/confirm` },
    });
    if (error) return setFormError(errorText(authErrorKey(error)));
    setFormError(null);
    setResent(true);
  }

  if (sentTo) {
    return (
      <div className="flex flex-col gap-4" data-testid="check-email">
        <FormMessage kind="success">{t("checkEmailBody", { email: sentTo })}</FormMessage>
        {formError ? <FormMessage kind="error">{formError}</FormMessage> : null}
        {resent ? <FormMessage kind="success">{t("resendConfirmationSent")}</FormMessage> : null}
        <Button variant="secondary" onPress={() => void resend()} testID="resend">
          {t("resendConfirmation")}
        </Button>
        <Link href="/sign-in" className={linkClass}>
          {t("backToSignIn")}
        </Link>
      </div>
    );
  }

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      noValidate
      className="flex flex-col gap-4"
      data-testid="sign-up-form"
    >
      <TextInput
        testID="display-name"
        label={t("displayName")}
        value={displayName}
        onChangeText={setDisplayName}
        autoComplete="name"
        error={errors.displayName ? validation(errors.displayName) : undefined}
      />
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
        autoComplete="new-password"
        error={errors.password ? validation(errors.password) : undefined}
      />
      <label className="flex flex-col gap-1 text-body font-medium text-foreground">
        {t("language")}
        <select
          data-testid="locale"
          value={locale}
          onChange={(e) => isLocale(e.target.value) && setLocale(e.target.value)}
          className="min-h-touch rounded-input border border-control bg-background px-2 font-normal text-foreground"
        >
          {LOCALES.map((l) => (
            <option key={l} value={l}>
              {i18n.t(`common:language.${l}`)}
            </option>
          ))}
        </select>
      </label>
      <div data-testid="form-error-slot">
        {formError ? (
          <FormMessage kind="error" testID="form-error">
            {formError}
          </FormMessage>
        ) : null}
      </div>
      <Button submit disabled={!hydrated} loading={busy} loadingLabel={t("signUp")} testID="submit">
        {t("signUp")}
      </Button>
      <p className="text-body">
        {t("haveAccount")}{" "}
        <Link href="/sign-in" className={linkClass}>
          {t("signIn")}
        </Link>
      </p>
    </form>
  );
}
