import { useState } from "react";
import { Text } from "react-native";
import { Button, Screen } from "@bsn/ui/native";
import { useTranslation } from "@bsn/i18n";
import { PlaceholderScreen } from "../components/PlaceholderScreen";
import { LanguageSwitcher } from "../components/LanguageSwitcher";
import { useSession } from "../lib/auth";
import { supabase } from "../lib/supabase";

export default function ProfileScreen() {
  const { t } = useTranslation("auth");
  const session = useSession();
  const [busy, setBusy] = useState(false);
  const name =
    (session?.user.user_metadata?.display_name as string | undefined) ?? session?.user.email ?? "";

  async function signOut() {
    setBusy(true);
    await supabase.auth.signOut();
    // The session listener swaps the app tabs for the auth stack.
  }

  return (
    <>
      <PlaceholderScreen titleKey="profile" />
      <Screen>
        <Text testID="user-name" className="text-body text-foreground">
          {t("signedInAs", { name })}
        </Text>
        {/* Language switcher slot */}
        <LanguageSwitcher />
        <Button
          variant="secondary"
          loading={busy}
          loadingLabel={t("signOut")}
          onPress={() => void signOut()}
          testID="sign-out"
        >
          {t("signOut")}
        </Button>
      </Screen>
    </>
  );
}
