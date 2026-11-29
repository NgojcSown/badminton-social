import "../global.css";
import { Stack } from "expo-router";
import { useTranslation } from "@bsn/i18n";
import { AuthLocaleSync, AuthProvider, useSession } from "../lib/auth";
import { AppI18nProvider } from "../lib/i18n";
import { DisplayPrefsProvider } from "../lib/display-prefs";
import { OnboardingProvider, useOnboarding } from "../lib/onboarding";
import { useStackScreenOptions } from "../components/GlassHeader";

function RootStack() {
  const { t } = useTranslation("nav");
  const { t: tSafety } = useTranslation("safety");
  const { t: tCourts } = useTranslation("courts");
  const session = useSession();
  const { t: tPlayer } = useTranslation("player");
  const { t: tClubs } = useTranslation("clubs");
  const { t: tChat } = useTranslation("chat");
  const { t: tTour } = useTranslation("tournaments");
  const { t: tBooking } = useTranslation("booking");
  const { t: tFeed } = useTranslation("feed");
  const screenOptions = useStackScreenOptions();
  const { onboarded } = useOnboarding();
  // Restoring the stored session: render nothing instead of flashing the sign-in screen.
  if (session === undefined || (session !== null && onboarded === undefined)) return null;
  const signedIn = session !== null;
  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Protected guard={signedIn && onboarded === false}>
        <Stack.Screen name="onboarding" options={{ title: tPlayer("onboardingTitle") }} />
      </Stack.Protected>
      <Stack.Protected guard={signedIn && onboarded === true}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: t("home") }} />
        <Stack.Screen name="more" options={{ title: t("more") }} />
        <Stack.Screen name="rankings" options={{ title: t("rankings") }} />
        <Stack.Screen name="tournaments" options={{ title: t("tournaments") }} />
        <Stack.Screen name="profile" options={{ title: t("profile") }} />
        <Stack.Screen name="player/[id]" options={{ title: tPlayer("title") }} />
        <Stack.Screen name="court/[id]" options={{ title: tCourts("title") }} />
        <Stack.Screen name="court/suggest" options={{ title: tCourts("suggestTitle") }} />
        <Stack.Screen name="club/[id]" options={{ title: tClubs("title") }} />
        <Stack.Screen name="session/[id]" options={{ title: tClubs("tabSessions") }} />
        <Stack.Screen name="tournament/[id]" options={{ title: tTour("title") }} />
        <Stack.Screen name="chat/[id]" options={{ title: tChat("title") }} />
        <Stack.Screen name="post/[id]" options={{ title: tFeed("postTitle") }} />
        <Stack.Screen name="bookings" options={{ title: tBooking("myBookings") }} />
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
        <DisplayPrefsProvider>
          <OnboardingProvider>
            <RootStack />
          </OnboardingProvider>
        </DisplayPrefsProvider>
      </AuthProvider>
    </AppI18nProvider>
  );
}
