import * as Linking from "expo-linking";
import { Link } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Button, TextInput } from "@bsn/ui/native";
import { authErrorKey, fieldErrors, signUpSchema } from "@bsn/core";
import { isLocale } from "@bsn/i18n";
import { AuthScreen, FormMessage } from "../../components/AuthScreen";
import { LanguageSwitcher } from "../../components/LanguageSwitcher";
import { supabase } from "../../lib/supabase";
import { useAuthI18n } from "../../lib/useAuthI18n";

export default function SignUpScreen() {
  const { t, i18n, validation, error: errorText } = useAuthI18n();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [resent, setResent] = useState(false);
  // The account language is the current UI language (changeable with the switcher below).
  const locale = isLocale(i18n.language) ? i18n.language : "vi";
  // Deep link back into the app: badminton-social://auth/confirm (exp://.../--/auth/confirm in Expo Go).
  const redirectTo = Linking.createURL("/auth/confirm");

  async function onSubmit() {
    setFormError(null);
    const parsed = signUpSchema.safeParse({ displayName, email, password, locale });
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    setBusy(true);
    const { error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        data: { display_name: parsed.data.displayName, locale: parsed.data.locale },
        emailRedirectTo: redirectTo,
      },
    });
    setBusy(false);
    if (error) return setFormError(errorText(authErrorKey(error)));
    // Same screen whether or not the email was already registered (no account enumeration).
    setSentTo(parsed.data.email);
  }

  async function resend() {
    if (!sentTo) return;
    const { error } = await supabase.auth.resend({
      type: "signup",
      email: sentTo,
      options: { emailRedirectTo: redirectTo },
    });
    if (error) return setFormError(errorText(authErrorKey(error)));
    setFormError(null);
    setResent(true);
  }

  if (sentTo) {
    return (
      <AuthScreen title={t("checkEmailTitle")}>
        <FormMessage kind="success" testID="check-email">
          {t("checkEmailBody", { email: sentTo })}
        </FormMessage>
        {formError ? <FormMessage kind="error">{formError}</FormMessage> : null}
        {resent ? <FormMessage kind="success">{t("resendConfirmationSent")}</FormMessage> : null}
        <Button variant="secondary" onPress={() => void resend()} testID="resend">
          {t("resendConfirmation")}
        </Button>
        <Link href="/sign-in" asChild>
          <Pressable accessibilityRole="link" className="min-h-touch justify-center">
            <Text className="text-body font-medium text-primary">{t("backToSignIn")}</Text>
          </Pressable>
        </Link>
      </AuthScreen>
    );
  }

  return (
    <AuthScreen title={t("signUpTitle")}>
      {formError ? (
        <FormMessage kind="error" testID="form-error">
          {formError}
        </FormMessage>
      ) : null}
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
      <LanguageSwitcher />
      <Button
        loading={busy}
        loadingLabel={t("signUp")}
        onPress={() => void onSubmit()}
        testID="submit"
      >
        {t("signUp")}
      </Button>
      <View className="flex-row flex-wrap items-center gap-2">
        <Text className="text-body text-foreground">{t("haveAccount")}</Text>
        <Link href="/sign-in" asChild>
          <Pressable accessibilityRole="link" className="min-h-touch justify-center">
            <Text className="text-body font-medium text-primary">{t("signIn")}</Text>
          </Pressable>
        </Link>
      </View>
    </AuthScreen>
  );
}
