import { useCallback, useEffect, useState } from "react";
import { FlatList, Pressable, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import {
  joinClub,
  listClubs,
  listSessions,
  sessionAction,
  type ClubListItem,
  type SessionListItem,
} from "@bsn/core";
import { Button, EmptyState } from "@bsn/ui/native";
import { useTranslation } from "@bsn/i18n";
import { supabase } from "../../lib/supabase";
import { useTabBarInset } from "../../lib/tab-bar-inset";

type Tab = "clubs" | "sessions" | "mine";
type T = (key: string, opts?: Record<string, unknown>) => string;

const vnd = (n: number) => `${new Intl.NumberFormat("vi-VN").format(n)} ₫`;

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

function Chip({
  label,
  selected,
  onPress,
  testID,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  testID?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      testID={testID}
      onPress={onPress}
      className={`min-h-touch justify-center rounded-full border px-4 ${selected ? "border-primary bg-primary" : "border-control bg-card"}`}
    >
      <Text
        className={`text-body font-semibold ${selected ? "text-primary-foreground" : "text-foreground"}`}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export default function ClubsScreen() {
  const tabInset = useTabBarInset();
  const { t, i18n } = useTranslation("clubs");
  const tt = t as unknown as T;
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("clubs");
  const [clubs, setClubs] = useState<ClubListItem[]>([]);
  const [sessions, setSessions] = useState<SessionListItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (tab === "sessions" || tab === "mine") {
      setSessions((await listSessions(supabase, { mine: tab === "mine" })).sessions);
    }
    if (tab === "clubs" || tab === "mine") {
      setClubs((await listClubs(supabase, { mine: tab === "mine" })).clubs);
    }
  }, [tab]);
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );
  useEffect(() => {
    void load();
  }, [load]);

  async function join(id: string) {
    const r = await joinClub(supabase, id);
    setError(r.ok ? null : r.error);
    if (r.ok) void load();
  }

  const tabs: [Tab, string][] = [
    ["clubs", "tabClubs"],
    ["sessions", "tabSessions"],
    ["mine", "tabMine"],
  ];

  return (
    <View className="flex-1 bg-canvas">
      <View className="gap-3 p-4">
        <View className="flex-row flex-wrap gap-2" accessibilityRole="tablist">
          {tabs.map(([k, label]) => (
            <Chip
              key={k}
              testID={`clubs-tab-${k}`}
              label={t(label as "title")}
              selected={tab === k}
              onPress={() => setTab(k)}
            />
          ))}
        </View>
        {error ? (
          <Text accessibilityRole="alert" className="text-caption text-danger">
            {tt(`error.${error}`)}
          </Text>
        ) : null}
      </View>
      <FlatList
        data={[
          ...(tab !== "sessions" ? clubs.map((c) => ({ kind: "club" as const, c })) : []),
          ...(tab !== "clubs" ? sessions.map((s) => ({ kind: "session" as const, s })) : []),
        ]}
        keyExtractor={(item) => (item.kind === "club" ? `c${item.c.id}` : `s${item.s.id}`)}
        contentContainerStyle={{ paddingBottom: tabInset }}
        contentContainerClassName="gap-3 px-4 pb-8"
        ListEmptyComponent={
          <EmptyState title={tab === "sessions" ? t("emptySessions") : t("empty")} />
        }
        renderItem={({ item }) =>
          item.kind === "club" ? (
            <Pressable
              accessibilityRole="button"
              testID="club-card"
              onPress={() => router.push({ pathname: "/club/[id]", params: { id: item.c.id } })}
              className="gap-1 rounded-card border border-border bg-card p-4"
            >
              <Text className="text-h3 font-bold text-foreground">{item.c.name}</Text>
              {item.c.description ? (
                <Text className="text-body text-muted">{item.c.description}</Text>
              ) : null}
              <Text className="text-caption text-muted">
                {t("members", { count: item.c.member_count })} ·{" "}
                {item.c.join_policy === "public" ? t("policyPublic") : t("policyApproval")}
              </Text>
              {item.c.my_status === "active" ? (
                <Text className="text-caption text-muted">{tt(`role.${item.c.my_role}`)}</Text>
              ) : item.c.my_status === "pending" ? (
                <Text className="text-caption text-muted">{t("requested")}</Text>
              ) : (
                <Button variant="secondary" onPress={() => void join(item.c.id)} testID="join-club">
                  {t("join")}
                </Button>
              )}
            </Pressable>
          ) : (
            <Pressable
              accessibilityRole="button"
              testID="session-card"
              onPress={() => router.push({ pathname: "/session/[id]", params: { id: item.s.id } })}
              className="gap-1 rounded-card border border-border bg-card p-4"
            >
              <Text className="text-h3 font-bold text-primary">
                {item.s.title || item.s.court_name}
              </Text>
              <Text className="text-body text-muted">
                {formatWhen(item.s.starts_at, i18n.language)} · {item.s.court_name}
              </Text>
              <Text className="text-body text-foreground">
                {t("joined", { joined: item.s.joined_count, max: item.s.max_slots })}
                {item.s.waitlist_count > 0
                  ? ` · ${t("waitlistCount", { count: item.s.waitlist_count })}`
                  : ""}
              </Text>
              <Text className="text-caption text-muted">
                {item.s.total_cost_vnd === 0
                  ? t("free")
                  : t("perPerson", {
                      amount: vnd(
                        item.s.joined_count >= item.s.max_slots
                          ? item.s.cost_per_person_vnd
                          : item.s.cost_if_full_vnd,
                      ),
                    })}
              </Text>
              <Text className="text-caption text-muted">
                {item.s.my_status === "joined"
                  ? t("statusJoined")
                  : item.s.my_status === "waitlist"
                    ? t("statusWaitlist")
                    : sessionAction(item.s) === "closed"
                      ? t("closed")
                      : ""}
              </Text>
            </Pressable>
          )
        }
      />
    </View>
  );
}
