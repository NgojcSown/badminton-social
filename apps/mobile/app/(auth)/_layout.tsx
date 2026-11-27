import { Stack } from "expo-router";
import { useAuthI18n } from "../../lib/useAuthI18n";

export default function AuthLayout() {
  const { t } = useAuthI18n();
  return (
    <Stack>
      <Stack.Screen name="sign-in" options={{ title: t("signIn") }} />
      <Stack.Screen name="sign-up" options={{ title: t("signUp") }} />
      <Stack.Screen name="forgot-password" options={{ title: t("forgotTitle") }} />
    </Stack>
  );
}
