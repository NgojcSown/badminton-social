import Link from "next/link";
import { avatarUrl, fetchPlayerProfile, fetchRegions } from "@bsn/core";
import { EmptyState, Screen } from "@bsn/ui/web";
import { ProfileActions } from "../../../components/profile/ProfileActions";
import { RatingSection } from "../../../components/ratings/RatingSection";
import { ProfileCard } from "../../../components/profile/ProfileCard";
import { getServerI18n } from "../../../lib/i18n-server";
import { getServerClient } from "../../../lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { t, locale } = await getServerI18n();
  const client = await getServerClient();
  const [profile, regions, { data: auth }] = await Promise.all([
    UUID.test(id) ? fetchPlayerProfile(client, id) : Promise.resolve(null),
    fetchRegions(client),
    client.auth.getUser(),
  ]);
  if (!profile) {
    return (
      <Screen>
        <EmptyState title={t("player:notFound")} description={t("player:notFoundHint")} />
        <Link href="/feed" className="text-body font-semibold text-primary">
          {t("player:back")}
        </Link>
      </Screen>
    );
  }
  const region = regions.find((r) => r.district_code === profile.district_code);
  const province = region ?? regions.find((r) => r.province_code === profile.province_code);
  return (
    <Screen>
      <ProfileCard
        profile={profile}
        region={
          region ??
          (province ? { ...province, district_name_vi: "", district_name_en: "" } : undefined)
        }
        avatarSrc={avatarUrl(client, profile.avatar_path)}
        t={
          ((k: string, o?: Record<string, unknown>) =>
            (t as never as (k: string, o?: unknown) => string)(`player:${k}`, o)) as never
        }
        vi={locale === "vi"}
        actions={
          !profile.is_self && auth.user ? (
            <ProfileActions
              viewerId={auth.user.id}
              targetId={profile.id}
              targetName={profile.display_name}
              following={!!profile.is_following}
            />
          ) : undefined
        }
      />
      {auth.user ? (
        <RatingSection userId={profile.id} provinceCode={profile.province_code} />
      ) : null}
      {profile.is_self ? (
        <Link href="/profile" className="text-body font-semibold text-primary">
          {t("player:edit")}
        </Link>
      ) : null}
    </Screen>
  );
}
