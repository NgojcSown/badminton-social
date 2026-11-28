import { redirect } from "next/navigation";
import { fetchMyProfile, fetchRegions } from "@bsn/core";
import { Heading, Screen } from "@bsn/ui/web";
import Link from "next/link";
import { DeleteAccountSection } from "../../components/safety/DeleteAccountSection";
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
  return (
    <Screen>
      <Heading level={1}>{t("player:editTitle")}</Heading>
      <Link href={`/players/${user.id}`} className="text-body font-semibold text-primary">
        {t("player:title")}
      </Link>
      <ProfileForm userId={user.id} profile={profile} regions={regions} mode="edit" />
      <DeleteAccountSection />
    </Screen>
  );
}
