import { useState } from "react";
import { Alert, Text } from "react-native";
import { deleteAccount, DELETE_ACCOUNT_CONFIRMATION } from "@bsn/core";
import { useTranslation } from "@bsn/i18n";
import { ProfileActions } from "../components/profile/ProfileActions";
import { ProfileEditor } from "../components/profile/ProfileEditor";
import { DisplayPrefsSection } from "../components/DisplayPrefsSection";
import { LanguageSwitcher } from "../components/LanguageSwitcher";
import { RatingSection } from "../components/RatingSection";
import { useSession } from "../lib/auth";
import { supabase } from "../lib/supabase";

export default function ProfileScreen() {
  const { t } = useTranslation("auth");
  const { t: tSafety } = useTranslation("safety");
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
      { text: tSafety("cancel"), style: "cancel" },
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
          <Text testID="user-name" className="text-body text-foreground">
            {t("signedInAs", { name })}
          </Text>
          <ProfileActions
            userId={session?.user.id}
            busy={busy}
            onSignOut={() => void signOut()}
            onDelete={confirmDelete}
          />
          {session ? <RatingSection userId={session.user.id} /> : null}
          <LanguageSwitcher />
          <DisplayPrefsSection />
        </>
      }
    />
  );
}
