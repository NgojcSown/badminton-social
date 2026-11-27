import { Stack } from "expo-router";
import { AppI18nProvider } from "../lib/i18n";

export default function RootLayout() {
  return (
    <AppI18nProvider>
      <Stack />
    </AppI18nProvider>
  );
}
