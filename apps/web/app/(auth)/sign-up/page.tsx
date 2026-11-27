import { AuthCard } from "../../../components/auth/AuthCard";
import { SignUpForm } from "../../../components/auth/SignUpForm";
import { getServerI18n } from "../../../lib/i18n-server";

export default async function SignUpPage() {
  const { t } = await getServerI18n();
  return (
    <AuthCard title={t("auth:signUpTitle")}>
      <SignUpForm />
    </AuthCard>
  );
}
