import { useCallback, useState } from "react";
import { Alert, ScrollView, Text, View } from "react-native";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import {
  canCancelNow,
  canResolveMatch,
  cancelSession,
  deleteMatch,
  fetchParticipants,
  fetchSessionMatches,
  getSession,
  joinSession,
  leaveSession,
  resolveMatch,
  sessionAction,
  type SessionListItem,
  type SessionMatch,
  type SessionParticipant,
} from "@bsn/core";
import { Button, EmptyState } from "@bsn/ui/native";
import { useTranslation } from "@bsn/i18n";
import { useSession } from "../../lib/auth";
import { cancelSessionConfirm } from "../../lib/cancel-session-confirm";
import { supabase } from "../../lib/supabase";

type T = (key: string, opts?: Record<string, unknown>) => string;
const vnd = (n: number) => `${new Intl.NumberFormat("vi-VN").format(n)} ₫`;

export default function SessionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, i18n } = useTranslation("clubs");
  const { t: tm } = useTranslation("manage");
  const tt = t as unknown as T;
  const userId = useSession()?.user.id ?? null;
  const [s, setS] = useState<SessionListItem | null | undefined>(undefined);
  const [people, setPeople] = useState<SessionParticipant[]>([]);
  const [matches, setMatches] = useState<SessionMatch[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const row = await getSession(supabase, id);
    setS(row);
    if (!row) return;
    setPeople(await fetchParticipants(supabase, id));
    setMatches(await fetchSessionMatches(supabase, id));
  }, [id]);
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  if (s === undefined || !userId) return null;
  if (s === null) return <EmptyState title={t("error.not_found")} />;

  const action = sessionAction(s);
  const name = (uid: string) =>
    people.find((p) => p.user_id === uid)?.display_name ?? uid.slice(0, 8);
  async function run(p: Promise<{ ok: boolean; error?: string }>) {
    const r = await p;
    setError(r.ok ? null : (r.error ?? "unknown"));
    if (r.ok) void load();
  }
  function confirmCancel(name: string) {
    const c = cancelSessionConfirm(tm as unknown as T, name, () => {
      void run(cancelSession(supabase, id));
    });
    Alert.alert(c.title, c.message, c.buttons);
  }
  const when = new Intl.DateTimeFormat(i18n.language === "vi" ? "vi-VN" : "en-GB", {
    timeZone: "Asia/Ho_Chi_Minh",
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(s.starts_at));

  return (
    <ScrollView className="flex-1 bg-canvas" contentContainerClassName="gap-3 p-4">
      <Text className="text-heading font-bold text-foreground" accessibilityRole="header">
        {s.title || s.court_name}
      </Text>
      <Text className="text-body text-muted">
        {when} · {s.court_name}
        {s.club_name ? ` · ${s.club_name}` : ""}
      </Text>
      {s.notes ? <Text className="text-body text-foreground">{s.notes}</Text> : null}
      <Text className="text-body text-foreground">
        {t("joined", { joined: s.joined_count, max: s.max_slots })}
        {s.min_level != null || s.max_level != null
          ? ` · ${t("levelRange", { min: s.min_level ?? 1, max: s.max_level ?? 7 })}`
          : ""}
      </Text>
      <Text className="text-body text-foreground" testID="cost">
        {s.total_cost_vnd === 0
          ? t("free")
          : `${t("perPerson", { amount: vnd(s.cost_per_person_vnd) })} · ${t("perPersonFull", {
              amount: vnd(s.cost_if_full_vnd),
              max: s.max_slots,
            })}`}
      </Text>
      {s.status === "cancelled" ? (
        <Text className="text-body text-danger">{t("cancelled")}</Text>
      ) : null}
      {error ? (
        <Text accessibilityRole="alert" className="text-caption text-danger">
          {tt(`error.${error}`)}
        </Text>
      ) : null}
      <View className="flex-row flex-wrap gap-2">
        {action === "join" || action === "join_waitlist" ? (
          <Button onPress={() => void run(joinSession(supabase, id))} testID="join-session">
            {action === "join" ? t("joinSession") : t("joinWaitlist")}
          </Button>
        ) : null}
        {action === "leave" ? (
          <Button
            variant="secondary"
            disabled={!canCancelNow(s)}
            onPress={() => void run(leaveSession(supabase, id))}
            testID="leave-session"
          >
            {t("leaveSession")}
          </Button>
        ) : null}
        {s.can_manage && s.status === "open" ? (
          <Button
            variant="secondary"
            onPress={() => confirmCancel(s.title || s.court_name)}
            testID="cancel-session"
          >
            {t("cancelSession")}
          </Button>
        ) : null}
      </View>

      <Text className="text-h3 font-bold text-foreground">{t("participants")}</Text>
      {people
        .filter((p) => p.status === "joined")
        .map((p) => (
          <Text key={p.user_id} className="text-body text-foreground">
            {p.display_name ?? p.user_id.slice(0, 8)}
          </Text>
        ))}
      {people.some((p) => p.status === "waitlist") ? (
        <>
          <Text className="text-h3 font-bold text-foreground">{t("waitlist")}</Text>
          {people
            .filter((p) => p.status === "waitlist")
            .map((p, i) => (
              <Text key={p.user_id} className="text-body text-foreground">
                {i + 1}. {p.display_name ?? p.user_id.slice(0, 8)}
              </Text>
            ))}
        </>
      ) : null}

      <Text className="text-h3 font-bold text-foreground">{t("results")}</Text>
      {matches.length === 0 ? <Text className="text-body text-muted">{t("noResults")}</Text> : null}
      {matches.map((m) => (
        <View
          key={m.id}
          className="gap-1 rounded-card border border-border bg-card p-3"
          testID="match-card"
        >
          <Text className="text-body text-foreground">
            {m.players
              .filter((p) => p.side === "a")
              .map((p) => name(p.user_id))
              .join(" + ")}{" "}
            vs{" "}
            {m.players
              .filter((p) => p.side === "b")
              .map((p) => name(p.user_id))
              .join(" + ")}
          </Text>
          <Text className="text-body text-foreground">
            {m.games.map((g) => `${g.a}-${g.b}`).join(", ")}
          </Text>
          <Text className="text-caption text-muted">{tt(`status.${m.status}`)}</Text>
          <View className="flex-row gap-2">
            {canResolveMatch(m, userId) ? (
              <>
                <Button
                  onPress={() => void run(resolveMatch(supabase, m.id, true))}
                  testID="confirm-match"
                >
                  {t("confirm")}
                </Button>
                <Button
                  variant="secondary"
                  onPress={() => void run(resolveMatch(supabase, m.id, false))}
                >
                  {t("dispute")}
                </Button>
              </>
            ) : null}
            {m.recorded_by === userId && m.status !== "confirmed" ? (
              <Button variant="secondary" onPress={() => void run(deleteMatch(supabase, m.id))}>
                {t("deleteResult")}
              </Button>
            ) : null}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}
