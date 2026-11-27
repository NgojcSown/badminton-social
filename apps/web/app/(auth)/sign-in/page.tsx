import { AuthCard } from "../../../components/auth/AuthCard";
import { SignInForm } from "../../../components/auth/SignInForm";
import { getServerI18n } from "../../../lib/i18n-server";

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  const { t } = await getServerI18n();
  return (
    <AuthCard title={t("auth:signInTitle")}>
      <SignInForm next={next} initialError={error === "confirm" ? "confirm" : undefined} />
    </AuthCard>
  );
}
