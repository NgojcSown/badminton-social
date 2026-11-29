import { Stack } from "expo-router";
import { useStackScreenOptions } from "../../components/GlassHeader";
import { useAuthI18n } from "../../lib/useAuthI18n";

export default function AuthLayout() {
  const { t } = useAuthI18n();
  const screenOptions = useStackScreenOptions();
  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen name="sign-in" options={{ title: t("signIn") }} />
      <Stack.Screen name="sign-up" options={{ title: t("signUp") }} />
      <Stack.Screen name="forgot-password" options={{ title: t("forgotTitle") }} />
    </Stack>
  );
}
