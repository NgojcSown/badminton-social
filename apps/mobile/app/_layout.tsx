import "../global.css";
import { Stack } from "expo-router";
import { useTranslation } from "@bsn/i18n";
import { AppI18nProvider } from "../lib/i18n";

function RootStack() {
  const { t } = useTranslation("nav");
  return (
    <Stack>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="profile" options={{ title: t("profile") }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AppI18nProvider>
      <RootStack />
    </AppI18nProvider>
  );
}
