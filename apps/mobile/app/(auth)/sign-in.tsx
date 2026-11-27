import { Link } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Button, TextInput } from "@bsn/ui/native";
import { authErrorKey, fieldErrors, signInSchema } from "@bsn/core";
import { AuthScreen, FormMessage } from "../../components/AuthScreen";
import { LanguageSwitcher } from "../../components/LanguageSwitcher";
import { supabase } from "../../lib/supabase";
import { useAuthI18n } from "../../lib/useAuthI18n";

export default function SignInScreen() {
  const { t, validation, error: errorText } = useAuthI18n();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit() {
    setFormError(null);
    const parsed = signInSchema.safeParse({ email, password });
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword(parsed.data);
    setBusy(false);
    // On success the session listener swaps the auth stack for the app tabs.
    if (error) setFormError(errorText(authErrorKey(error)));
  }

  return (
    <AuthScreen title={t("signInTitle")}>
      {formError ? (
        <FormMessage kind="error" testID="form-error">
          {formError}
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
      <TextInput
        testID="password"
        label={t("password")}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="current-password"
        error={errors.password ? validation(errors.password) : undefined}
      />
      <Button
        loading={busy}
        loadingLabel={t("signIn")}
        onPress={() => void onSubmit()}
        testID="submit"
      >
        {t("signIn")}
      </Button>
      <Link href="/forgot-password" asChild>
        <Pressable accessibilityRole="link" className="min-h-touch justify-center">
          <Text className="text-body font-medium text-primary">{t("forgotPassword")}</Text>
        </Pressable>
      </Link>
      <View className="flex-row flex-wrap items-center gap-2">
        <Text className="text-body text-foreground">{t("noAccount")}</Text>
        <Link href="/sign-up" asChild>
          <Pressable
            accessibilityRole="link"
            testID="to-sign-up"
            className="min-h-touch justify-center"
          >
            <Text className="text-body font-medium text-primary">{t("signUp")}</Text>
          </Pressable>
        </Link>
      </View>
      <LanguageSwitcher />
    </AuthScreen>
  );
}
