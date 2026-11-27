import { Link, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, Text } from "react-native";
import { Button, TextInput } from "@bsn/ui/native";
import { authErrorKey, fieldErrors, resetPasswordSchema } from "@bsn/core";
import { AuthScreen, FormMessage } from "../components/AuthScreen";
import { useSession } from "../lib/auth";
import { supabase } from "../lib/supabase";
import { useAuthI18n } from "../lib/useAuthI18n";

/** Opened from the reset email (via auth/confirm) with a recovery session. */
export default function ResetPasswordScreen() {
  const { t, validation, error: errorText } = useAuthI18n();
  const session = useSession();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit() {
    setFormError(null);
    const parsed = resetPasswordSchema.safeParse({ password, confirmPassword });
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
    setBusy(false);
    if (error) return setFormError(errorText(authErrorKey(error)));
    router.replace("/feed");
  }

  if (!session) {
    return (
      <AuthScreen title={t("resetTitle")}>
        <FormMessage kind="error" testID="link-invalid">
          {t("resetLinkInvalid")}
        </FormMessage>
        <Link href="/forgot-password" asChild>
          <Pressable accessibilityRole="link" className="min-h-touch justify-center">
            <Text className="text-body font-medium text-primary">{t("forgotTitle")}</Text>
          </Pressable>
        </Link>
      </AuthScreen>
    );
  }

  return (
    <AuthScreen title={t("resetTitle")}>
      {formError ? (
        <FormMessage kind="error" testID="form-error">
          {formError}
        </FormMessage>
      ) : null}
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
      <Button
        loading={busy}
        loadingLabel={t("resetSubmit")}
        onPress={() => void onSubmit()}
        testID="submit"
      >
        {t("resetSubmit")}
      </Button>
    </AuthScreen>
  );
}
