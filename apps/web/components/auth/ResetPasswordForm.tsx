"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { Button, TextInput } from "@bsn/ui/web";
import { authErrorKey, fieldErrors, resetPasswordSchema } from "@bsn/core";
import { getBrowserClient } from "../../lib/supabase/browser";
import { FormMessage } from "./AuthCard";
import { useFocusFirstInvalid } from "../../lib/focus-invalid";
import { useAuthI18n } from "./useAuthI18n";
import { useHydrated } from "../../lib/use-hydrated";

export function ResetPasswordForm() {
  const { t, validation, error: errorText } = useAuthI18n();
  const hydrated = useHydrated();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  useFocusFirstInvalid(formRef, errors, formError);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const parsed = resetPasswordSchema.safeParse({ password, confirmPassword });
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    setBusy(true);
    const { error } = await getBrowserClient().auth.updateUser({ password: parsed.data.password });
    if (error) {
      setBusy(false);
      return setFormError(errorText(authErrorKey(error)));
    }
    router.replace("/feed");
    router.refresh();
  }

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      noValidate
      className="flex flex-col gap-4"
      data-testid="reset-form"
    >
      <TextInput
        testID="password"
        label={t("newPassword")}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="new-password"
        error={errors.password ? validation(errors.password) : undefined}
      />
      <TextInput
        testID="confirm-password"
        label={t("confirmPassword")}
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        secureTextEntry
        autoComplete="new-password"
        error={errors.confirmPassword ? validation(errors.confirmPassword) : undefined}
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
        loadingLabel={t("resetSubmit")}
        testID="submit"
      >
        {t("resetSubmit")}
      </Button>
    </form>
  );
}
