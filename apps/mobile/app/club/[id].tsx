import { useCallback, useState } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import {
  fetchClubMembers,
  fetchRegions,
  getClub,
  joinClub,
  leaveClub,
  listSessions,
  type ClubListItem,
  type ClubMember,
  type SessionListItem,
} from "@bsn/core";
import { Avatar, Button, EmptyState } from "@bsn/ui/native";
import { useTranslation } from "@bsn/i18n";
import { activeMembersByRole, clubViewerAction, regionLabel } from "../../lib/club-format";
import { supabase } from "../../lib/supabase";

type T = (key: string, opts?: Record<string, unknown>) => string;
type Regions = Awaited<ReturnType<typeof fetchRegions>>;

function formatWhen(iso: string, locale: string) {
  return new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-GB", {
    timeZone: "Asia/Ho_Chi_Minh",
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export default function ClubDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, i18n } = useTranslation("clubs");
  const tt = t as unknown as T;
  const router = useRouter();
  const [club, setClub] = useState<ClubListItem | null | undefined>(undefined);
  const [members, setMembers] = useState<ClubMember[]>([]);
  const [sessions, setSessions] = useState<SessionListItem[]>([]);
  const [regions, setRegions] = useState<Regions>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const row = await getClub(supabase, id);
      setClub(row);
      if (!row) return;
      const [m, s, r] = await Promise.all([
        fetchClubMembers(supabase, id),
        listSessions(supabase, { clubId: id }),
        fetchRegions(supabase),
      ]);
      setMembers(m);
      setSessions(s.sessions);
      setRegions(r);
    } catch {
      setClub((c) => c ?? null);
      setError("unknown");
    }
  }, [id]);
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  if (club === undefined) return null;
  if (club === null) {
    return (
      <View className="flex-1 bg-canvas p-4">
        <EmptyState title={t("clubNotFound")} />
      </View>
    );
  }

  const action = clubViewerAction(club.my_status, club.my_role);
  const roster = activeMembersByRole(members);
  const place = regionLabel(regions, club.province_code, club.district_code, i18n.language);

  async function run(p: Promise<{ ok: boolean; error?: string }>) {
    setBusy(true);
    const r = await p;
    setBusy(false);
    setError(r.ok ? null : (r.error ?? "unknown"));
    if (r.ok) await load();
  }
  function confirmLeave() {
    Alert.alert(t("leaveConfirm"), club?.name, [
      { text: t("cancelAction"), style: "cancel" },
      { text: t("leave"), style: "destructive", onPress: () => void run(leaveClub(supabase, id)) },
    ]);
  }

  return (
    <ScrollView className="flex-1 bg-canvas" contentContainerClassName="gap-4 p-4 pb-10">
      <View className="gap-2" testID="club-header">
        <View className="flex-row items-center gap-3">
          <Avatar name={club.name} size="lg" />
          <View className="flex-1">
            <Text accessibilityRole="header" className="text-h2 font-bold text-foreground">
              {club.name}
            </Text>
            {place ? <Text className="text-body text-muted">{place}</Text> : null}
          </View>
        </View>
        <Text className="text-caption text-muted">
          {t("members", { count: club.member_count })} ·{" "}
          {club.join_policy === "public" ? t("policyPublic") : t("policyApproval")}
        </Text>
        {club.description ? (
          <Text className="text-body text-foreground">{club.description}</Text>
        ) : null}
        {error ? (
          <Text accessibilityRole="alert" className="text-caption text-danger">
            {tt(`error.${error}`)}
          </Text>
        ) : null}
        {action === "join" ? (
          <Button
            disabled={busy}
            testID="club-join"
            onPress={() => void run(joinClub(supabase, id))}
          >
            {t("join")}
          </Button>
        ) : action === "leave" ? (
          <Button variant="secondary" disabled={busy} testID="club-leave" onPress={confirmLeave}>
            {t("leave")}
          </Button>
        ) : action === "pending" ? (
          <Text className="text-caption text-muted">{t("requested")}</Text>
        ) : null}
      </View>

      <View className="gap-2">
        <Text accessibilityRole="header" className="text-h3 font-bold text-foreground">
          {t("roster")}
        </Text>
        {roster.length === 0 ? (
          <Text className="text-body text-muted">{t("noMembers")}</Text>
        ) : (
          roster.map((m) => (
            <Pressable
              key={m.user_id}
              accessibilityRole="button"
              testID="club-member"
              onPress={() => router.push({ pathname: "/player/[id]", params: { id: m.user_id } })}
              className="min-h-touch flex-row items-center gap-3 rounded-card border border-border bg-card p-3"
            >
              <Avatar name={m.display_name ?? "?"} size="sm" />
              <Text className="flex-1 text-body text-foreground">{m.display_name ?? "—"}</Text>
              <Text className="text-caption text-muted">{tt(`role.${m.role}`)}</Text>
            </Pressable>
          ))
        )}
      </View>

      <View className="gap-2">
        <Text accessibilityRole="header" className="text-h3 font-bold text-foreground">
          {t("sessionsOfClub")}
        </Text>
        {sessions.length === 0 ? (
          <Text className="text-body text-muted">{t("noClubSessions")}</Text>
        ) : (
          sessions.map((s) => (
            <Pressable
              key={s.id}
              accessibilityRole="button"
              testID="club-session"
              onPress={() => router.push({ pathname: "/session/[id]", params: { id: s.id } })}
              className="gap-1 rounded-card border border-border bg-card p-4"
            >
              <Text className="text-h3 font-bold text-primary">{s.title || s.court_name}</Text>
              <Text className="text-body text-muted">
                {formatWhen(s.starts_at, i18n.language)} · {s.court_name}
              </Text>
              <Text className="text-caption text-foreground">
                {t("joined", { joined: s.joined_count, max: s.max_slots })}
              </Text>
            </Pressable>
          ))
        )}
      </View>
    </ScrollView>
  );
}
