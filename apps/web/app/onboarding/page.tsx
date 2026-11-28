import { redirect } from "next/navigation";
import { fetchMyProfile, fetchRegions, isOnboarded } from "@bsn/core";
import { Heading, Screen } from "@bsn/ui/web";
import { ProfileForm } from "../../components/profile/ProfileForm";
import { getServerI18n } from "../../lib/i18n-server";
import { getServerClient } from "../../lib/supabase/server";

export default async function Page() {
  const { t } = await getServerI18n();
  const client = await getServerClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) redirect("/sign-in");
  const [profile, regions] = await Promise.all([fetchMyProfile(client), fetchRegions(client)]);
  if (isOnboarded(profile)) redirect("/feed");
  return (
    <Screen>
      <Heading level={1}>{t("player:onboardingTitle")}</Heading>
      <p className="text-body text-muted">{t("player:onboardingIntro")}</p>
      <ProfileForm userId={user.id} profile={profile} regions={regions} mode="onboarding" />
    </Screen>
  );
}
