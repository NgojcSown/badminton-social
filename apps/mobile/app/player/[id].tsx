import { useCallback, useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { Image } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Avatar, Button, EmptyState, Heading } from "@bsn/ui/native";
import {
  avatarUrl,
  blockUser,
  fetchPlayerProfile,
  fetchRegions,
  followUser,
  reportContent,
  startConversation,
  unfollowUser,
  type PlayerProfile,
} from "@bsn/core";
import { useTranslation } from "@bsn/i18n";
import { RatingSection } from "../../components/RatingSection";
import { useSession } from "../../lib/auth";
import { supabase } from "../../lib/supabase";

type Region = Awaited<ReturnType<typeof fetchRegions>>[number];

export default function PlayerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, i18n } = useTranslation("player");
  const { t: tChat } = useTranslation("chat");
  const vi = i18n.language === "vi";
  const router = useRouter();
  const viewerId = useSession()?.user.id;
  const [state, setState] = useState<{ profile: PlayerProfile | null; regions: Region[] } | null>(
    null,
  );
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [profile, regions] = await Promise.all([
      fetchPlayerProfile(supabase, id),
      fetchRegions(supabase),
    ]);
    setState({ profile, regions });
  }, [id]);
  useEffect(() => {
    void load();
  }, [load]);

  if (!state) return null;
  const { profile, regions } = state;
  if (!profile) {
    return (
      <View className="flex-1 gap-4 bg-background p-4">
        <EmptyState title={t("notFound")} description={t("notFoundHint")} />
      </View>
    );
  }
  const region = regions.find((r) => r.district_code === profile.district_code);
  const province = regions.find((r) => r.province_code === profile.province_code);
  const provinceName = province ? (vi ? province.province_name_vi : province.province_name_en) : "";
  const area = region
    ? `${vi ? region.district_name_vi : region.district_name_en}, ${provinceName}`
    : provinceName
      ? `${provinceName} · ${t("districtHidden")}`
      : "";
  const src = avatarUrl(supabase, profile.avatar_path);
  const name = profile.display_name ?? "";
  const details = [
    profile.skill_level != null ? `${t("level")}: ${profile.skill_level}` : null,
    profile.play_style ? t(`playStyles.${profile.play_style as "singles"}`) : null,
    profile.handedness ? t(`handednesses.${profile.handedness as "right"}`) : null,
  ].filter(Boolean);

  async function toggleFollow() {
    if (!viewerId || !profile) return;
    const ok = profile.is_following
      ? await unfollowUser(supabase, viewerId, profile.id!)
      : await followUser(supabase, viewerId, profile.id!);
    if (ok) await load();
    else setMessage(t("followFailed"));
  }

  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="gap-3 p-4">
      <View className="flex-row items-center gap-4">
        {src ? (
          <Image
            source={{ uri: src }}
            accessibilityLabel={name}
            className="h-20 w-20 rounded-full"
          />
        ) : (
          <Avatar name={name} size="lg" />
        )}
        <View className="flex-1">
          <Heading level={2}>{name}</Heading>
          <Text className="text-body text-muted" testID="profile-area">
            {area}
          </Text>
        </View>
      </View>
      {details.length > 0 ? (
        <Text className="text-body text-foreground">{details.join(" · ")}</Text>
      ) : null}
      {profile.skill_level != null ? (
        <Text className="text-caption text-muted">
          {t(`levels.${profile.skill_level}` as never)}
        </Text>
      ) : null}
      <Text className="text-body text-foreground">{profile.bio || t("noBio")}</Text>
      <Text className="text-caption text-muted" testID="profile-counts">
        {`${profile.follower_count} ${t("followers")} · ${profile.following_count} ${t("following")}`}
      </Text>
      {profile.is_self ? (
        <Button variant="secondary" onPress={() => router.push("/profile")}>
          {t("edit")}
        </Button>
      ) : viewerId ? (
        <View className="gap-2">
          <Button
            variant={profile.is_following ? "secondary" : "primary"}
            onPress={() => void toggleFollow()}
            testID="follow-toggle"
          >
            {profile.is_following ? t("unfollow") : t("follow")}
          </Button>
          <Button
            variant="secondary"
            testID="message-user"
            onPress={() =>
              void startConversation(supabase, profile.id!).then((r) =>
                r.ok
                  ? router.push(`/chat/${r.id}`)
                  : setMessage(tChat(`error.${r.error}` as "error.network")),
              )
            }
          >
            {tChat("message")}
          </Button>
          <Button
            variant="ghost"
            testID="report-user"
            onPress={() =>
              void reportContent(supabase, {
                reporterId: viewerId,
                targetType: "user",
                targetId: profile.id!,
                reason: "inappropriate",
              }).then((ok) => setMessage(ok ? t("reported") : t("followFailed")))
            }
          >
            {t("report")}
          </Button>
          <Button
            variant="ghost"
            testID="block-user"
            onPress={() =>
              void blockUser(supabase, viewerId, profile.id!).then((ok) =>
                ok ? router.back() : setMessage(t("followFailed")),
              )
            }
          >
            {t("block")}
          </Button>
        </View>
      ) : null}
      <RatingSection userId={profile.id!} provinceCode={profile.province_code} />
      {message ? <Text className="text-body text-muted">{message}</Text> : null}
    </ScrollView>
  );
}
