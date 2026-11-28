import "../global.css";
import { Stack } from "expo-router";
import { useTranslation } from "@bsn/i18n";
import { AuthLocaleSync, AuthProvider, useSession } from "../lib/auth";
import { AppI18nProvider } from "../lib/i18n";

function RootStack() {
  const { t } = useTranslation("nav");
  const { t: tSafety } = useTranslation("safety");
  const { t: tCourts } = useTranslation("courts");
  const session = useSession();
  // Restoring the stored session: render nothing instead of flashing the sign-in screen.
  if (session === undefined) return null;
  const signedIn = session !== null;
  return (
    <Stack>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="profile" options={{ title: t("profile") }} />
        <Stack.Screen name="court/[id]" options={{ title: tCourts("title") }} />
        <Stack.Screen name="court/suggest" options={{ title: tCourts("suggestTitle") }} />
        <Stack.Screen name="notifications" options={{ title: tSafety("notifications") }} />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      </Stack.Protected>
      {/* Reachable in both states: the email links sign the user in before these render. */}
      <Stack.Screen name="auth/confirm" options={{ headerShown: false }} />
      <Stack.Screen name="reset-password" options={{ headerShown: false }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AppI18nProvider>
      <AuthProvider>
        <AuthLocaleSync />
        <RootStack />
      </AuthProvider>
    </AppI18nProvider>
  );
}
