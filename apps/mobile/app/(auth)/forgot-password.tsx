import * as Linking from "expo-linking";
import { Link } from "expo-router";
import { useState } from "react";
import { Pressable, Text } from "react-native";
import { Button, TextInput } from "@bsn/ui/native";
import { authErrorKey, fieldErrors, forgotPasswordSchema } from "@bsn/core";
import { AuthScreen, FormMessage } from "../../components/AuthScreen";
import { supabase } from "../../lib/supabase";
import { useAuthI18n } from "../../lib/useAuthI18n";

export default function ForgotPasswordScreen() {
  const { t, validation, error: errorText } = useAuthI18n();
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function onSubmit() {
    setFormError(null);
    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
      redirectTo: Linking.createURL("/auth/confirm"),
    });
    setBusy(false);
    // Only surface rate-limit/network problems. Never reveal whether the email is registered.
    const key = error ? authErrorKey(error) : null;
    if (key === "rateLimited" || key === "network") return setFormError(errorText(key));
    setSent(true);
  }

  return (
    <AuthScreen title={t("forgotTitle")}>
      <Text className="text-body text-muted">{t("forgotHint")}</Text>
      {formError ? (
        <FormMessage kind="error" testID="form-error">
          {formError}
        </FormMessage>
      ) : null}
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
      <Button
        loading={busy}
        loadingLabel={t("sendResetLink")}
        onPress={() => void onSubmit()}
        testID="submit"
      >
        {t("sendResetLink")}
      </Button>
      <Link href="/sign-in" asChild>
        <Pressable accessibilityRole="link" className="min-h-touch justify-center">
          <Text className="text-body font-medium text-primary">{t("backToSignIn")}</Text>
        </Pressable>
      </Link>
    </AuthScreen>
  );
}
