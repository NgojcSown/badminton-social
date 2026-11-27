import Link from "next/link";
import { AuthCard, FormMessage, linkClass } from "../../../components/auth/AuthCard";
import { ResetPasswordForm } from "../../../components/auth/ResetPasswordForm";
import { getServerI18n } from "../../../lib/i18n-server";
import { getServerClient } from "../../../lib/supabase/server";

/** Reached from the reset email via /auth/confirm, which signs the user in with a recovery session. */
export default async function ResetPasswordPage() {
  const { t } = await getServerI18n();
  const supabase = await getServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return (
    <AuthCard title={t("auth:resetTitle")}>
      {user ? (
        <ResetPasswordForm />
      ) : (
        <div className="flex flex-col gap-4">
          <FormMessage kind="error" testID="link-invalid">
            {t("auth:resetLinkInvalid")}
          </FormMessage>
          <Link href="/forgot-password" className={linkClass}>
            {t("auth:forgotTitle")}
          </Link>
        </div>
      )}
    </AuthCard>
  );
}
