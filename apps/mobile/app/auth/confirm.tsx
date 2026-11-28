import { Redirect, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Text } from "react-native";
import type { EmailOtpType } from "@bsn/core";
import { AuthScreen, FormMessage } from "../../components/AuthScreen";
import { useHomeRoute } from "../../lib/useHomeRoute";
import { supabase } from "../../lib/supabase";
import { useAuthI18n } from "../../lib/useAuthI18n";

const TYPES: readonly string[] = ["signup", "recovery", "email", "email_change", "invite"];

/**
 * Deep link target of the confirmation and reset emails (`badminton-social://auth/confirm?token_hash=...&type=...`).
 * Exchanges the token hash for a session, then continues to the app or to the new-password screen.
 */
export default function ConfirmScreen() {
  const { t } = useAuthI18n();
  const home = useHomeRoute();
  const { token_hash, type } = useLocalSearchParams<{ token_hash?: string; type?: string }>();
  const [failed, setFailed] = useState(false);
  const [done, setDone] = useState<"app" | "reset" | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (!token_hash || !type || !TYPES.includes(type)) return setFailed(true);
    void supabase.auth.verifyOtp({ type: type as EmailOtpType, token_hash }).then(({ error }) => {
      if (error) setFailed(true);
      else setDone(type === "recovery" ? "reset" : "app");
    });
  }, [token_hash, type]);

  if (done === "reset") return <Redirect href="/reset-password" />;
  if (done === "app" && home && home !== "/sign-in") return <Redirect href={home} />;
  if (failed) {
    return (
      <AuthScreen title={t("signIn")}>
        <FormMessage kind="error" testID="confirm-failed">
          {t("confirmFailed")}
        </FormMessage>
        <Redirect href="/sign-in" />
      </AuthScreen>
    );
  }
  return (
    <AuthScreen title={t("signIn")}>
      <Text className="text-body text-foreground">{t("confirming")}</Text>
    </AuthScreen>
  );
}
