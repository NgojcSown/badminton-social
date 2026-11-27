import { AuthCard } from "../../../components/auth/AuthCard";
import { ForgotPasswordForm } from "../../../components/auth/ForgotPasswordForm";
import { getServerI18n } from "../../../lib/i18n-server";

export default async function ForgotPasswordPage() {
  const { t } = await getServerI18n();
  return (
    <AuthCard title={t("auth:forgotTitle")}>
      <ForgotPasswordForm />
    </AuthCard>
  );
}
