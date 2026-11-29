import { useState } from "react";
import { Alert, Text } from "react-native";
import { useRouter } from "expo-router";
import { Button } from "@bsn/ui/native";
import { deleteAccount, DELETE_ACCOUNT_CONFIRMATION } from "@bsn/core";
import { useTranslation } from "@bsn/i18n";
import { ProfileEditor } from "../components/profile/ProfileEditor";
import { DisplayPrefsSection } from "../components/DisplayPrefsSection";
import { LanguageSwitcher } from "../components/LanguageSwitcher";
import { RatingSection } from "../components/RatingSection";
import { useSession } from "../lib/auth";
import { supabase } from "../lib/supabase";

export default function ProfileScreen() {
  const { t } = useTranslation("auth");
  const { t: tSafety } = useTranslation("safety");
  const { t: tPlayer } = useTranslation("player");
  const { t: tBooking } = useTranslation("booking");
  const router = useRouter();
  const session = useSession();
  const [busy, setBusy] = useState(false);
  const name =
    (session?.user.user_metadata?.display_name as string | undefined) ?? session?.user.email ?? "";

  async function signOut() {
    setBusy(true);
    await supabase.auth.signOut();
    // The session listener swaps the app tabs for the auth stack.
  }

  function confirmDelete() {
    Alert.alert(tSafety("deleteAccount"), tSafety("deleteAccountWarning"), [
      { text: t("cancel", { defaultValue: "Cancel" }), style: "cancel" },
      {
        text: tSafety("deleteAccountConfirm"),
        style: "destructive",
        onPress: () => {
          void deleteAccount(supabase, DELETE_ACCOUNT_CONFIRMATION).then((ok) => {
            if (!ok) Alert.alert(tSafety("deleteAccountFailed"));
          });
        },
      },
    ]);
  }

  return (
    <ProfileEditor
      mode="edit"
      footer={
        <>
          {session ? <RatingSection userId={session.user.id} /> : null}
          <Text testID="user-name" className="text-body text-foreground">
            {t("signedInAs", { name })}
          </Text>
          {/* Language switcher slot */}
          <LanguageSwitcher />
          <DisplayPrefsSection />
          <Button
            variant="secondary"
            loading={busy}
            loadingLabel={t("signOut")}
            onPress={() => void signOut()}
            testID="sign-out"
          >
            {t("signOut")}
          </Button>
          <Button
            variant="secondary"
            onPress={() => session && router.push(`/player/${session.user.id}`)}
            testID="open-public-profile"
          >
            {tPlayer("title")}
          </Button>
          <Button
            variant="secondary"
            onPress={() => router.push("/notifications")}
            testID="open-notifications"
          >
            {tSafety("notifications")}
          </Button>
          <Button
            variant="secondary"
            onPress={() => router.push("/bookings")}
            testID="open-bookings"
          >
            {tBooking("myBookings")}
          </Button>
          <Button variant="secondary" onPress={confirmDelete} testID="delete-account">
            {tSafety("deleteAccount")}
          </Button>
        </>
      }
    />
  );
}
