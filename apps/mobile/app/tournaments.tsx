import { useCallback, useState } from "react";
import { FlatList, Pressable, Text, View, useWindowDimensions } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import {
  TOURNAMENT_STATUSES,
  fetchMyMatches,
  listTournaments,
  type MyTournamentMatch,
  type TournamentListItem,
  type TournamentStatus,
} from "@bsn/core";
import { Ionicons } from "@expo/vector-icons";
import { Button, EmptyState, StatusChip } from "@bsn/ui/native";
import { useThemeColors } from "../lib/theme";
import { entryTone, matchTone, tournamentTone } from "../lib/status-tone";
import { useTranslation } from "@bsn/i18n";
import { formatStartsOn } from "../lib/tournament-format";
import { Chip, ChipRow } from "../components/Chip";
import { Segmented } from "../components/Segmented";
import { isLargeText } from "../lib/large-text";
import { useSession } from "../lib/auth";
import { supabase } from "../lib/supabase";

type Tab = "all" | "mine" | "matches";
type T = (key: string, opts?: Record<string, unknown>) => string;

export default function TournamentsScreen() {
  const { t, i18n } = useTranslation("tournaments");
  const tt = t as unknown as T;
  const locale = i18n.language === "vi" ? "vi" : "en";
  const router = useRouter();
  const userId = useSession()?.user.id ?? null;
  const theme = useThemeColors();
  const largeText = isLargeText(useWindowDimensions().fontScale);
  const [filtersToggled, setFiltersToggled] = useState<boolean | null>(null);
  const [tab, setTab] = useState<Tab>("all");
  const [status, setStatus] = useState<"" | TournamentStatus>("");
  const [items, setItems] = useState<TournamentListItem[] | null>(null);
  const [matches, setMatches] = useState<MyTournamentMatch[] | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (tab === "matches") {
        if (userId) void fetchMyMatches(supabase, userId).then(setMatches);
      } else {
        void listTournaments(supabase, { mine: tab === "mine", status: status || undefined }).then(
          (p) => setItems(p.tournaments),
        );
      }
    }, [tab, status, userId]),
  );

  const when = (iso: string) =>
    new Intl.DateTimeFormat(i18n.language === "vi" ? "vi-VN" : "en-GB", {
      timeZone: "Asia/Ho_Chi_Minh",
      weekday: "short",
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));

  const filtersOpen = filtersToggled ?? !largeText;
  const scopeOptions = [
    { value: "all" as const, label: tt("tabAll"), testID: "tournaments-tab-all" },
    { value: "mine" as const, label: tt("tabMine"), testID: "tournaments-tab-mine" },
    { value: "matches" as const, label: tt("tabMatches"), testID: "tournaments-tab-matches" },
  ];
  const summary = [
    scopeOptions.find((o) => o.value === tab)?.label,
    tab !== "matches" && status ? tt(`statuses.${status}`) : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const header = (
    <View className="gap-3 pb-2">
      <Pressable
        testID="tournaments-filters-toggle"
        accessibilityRole="button"
        accessibilityState={{ expanded: filtersOpen }}
        accessibilityLabel={`${tt("filtersToggle")}, ${summary}`}
        onPress={() => setFiltersToggled(!filtersOpen)}
        className="min-h-touch flex-row items-center gap-2 rounded-card border border-border bg-card px-4"
      >
        <Text className="text-body font-semibold text-foreground">{tt("filtersToggle")}</Text>
        <Text numberOfLines={1} className="flex-1 text-caption text-muted">
          {summary}
        </Text>
        <Ionicons
          name={filtersOpen ? "chevron-up" : "chevron-down"}
          size={20}
          color={theme.muted}
          accessibilityElementsHidden
          importantForAccessibility="no"
        />
      </Pressable>
      {filtersOpen ? (
        <View className="gap-3" testID="tournaments-filters">
          <View className="gap-1">
            <Text className="text-caption font-semibold text-muted">{tt("filterScope")}</Text>
            <Segmented
              testID="tournaments-tabs"
              options={scopeOptions}
              value={tab}
              onChange={setTab}
            />
          </View>
          {tab !== "matches" ? (
            <View className="gap-1">
              <Text className="text-caption font-semibold text-muted">{tt("filterStatus")}</Text>
              <ChipRow testID="tournaments-status-filters" fade>
                <Chip
                  label={tt("filterAny")}
                  selected={status === ""}
                  onPress={() => setStatus("")}
                  testID="filter-status-any"
                />
                {TOURNAMENT_STATUSES.filter((s) => s !== "draft").map((s) => (
                  <Chip
                    key={s}
                    label={tt(`statuses.${s}`)}
                    selected={status === s}
                    onPress={() => setStatus(s)}
                    testID={`filter-status-${s}`}
                  />
                ))}
              </ChipRow>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );

  if (tab === "matches") {
    return (
      <FlatList
        className="flex-1 bg-canvas"
        contentContainerClassName="gap-3 p-4"
        ListHeaderComponent={header}
        data={matches ?? []}
        keyExtractor={(m) => m.id}
        ListEmptyComponent={matches ? <EmptyState title={t("emptyMatches")} /> : undefined}
        renderItem={({ item: m }) => (
          <Pressable
            accessibilityRole="button"
            testID="my-match"
            onPress={() => router.push(`/tournament/${m.tournament_id}`)}
            className="gap-1 rounded-card border border-border bg-card p-4"
          >
            <Text className="text-h3 font-bold text-foreground">{m.tournament_name}</Text>
            <Text className="text-body text-foreground">vs {m.opponent_label || t("tbd")}</Text>
            <StatusChip tone={matchTone(m.status)} label={tt(`matchStatuses.${m.status}`)} />
            <Text className="text-caption text-muted">
              {m.scheduled_at ? when(m.scheduled_at) : ""}
              {m.court_label ? `${m.scheduled_at ? " · " : ""}${m.court_label}` : ""}
            </Text>
            {m.games.length > 0 ? (
              <Text className="text-caption text-muted">
                {m.games.map((g) => `${g.a}–${g.b}`).join(" · ")}
              </Text>
            ) : null}
          </Pressable>
        )}
      />
    );
  }

  return (
    <FlatList
      className="flex-1 bg-canvas"
      contentContainerClassName="gap-3 p-4"
      ListHeaderComponent={header}
      data={items ?? []}
      keyExtractor={(i) => i.id}
      ListEmptyComponent={items ? <EmptyState title={t("empty")} /> : undefined}
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button"
          testID="tournament-card"
          onPress={() => router.push(`/tournament/${item.id}`)}
          className="gap-1 rounded-card border border-border bg-card p-4"
        >
          <Text className="text-h3 font-bold text-foreground">{item.name}</Text>
          <Text className="text-body text-muted">
            {formatStartsOn(item.starts_on, locale)}
            {item.court_name ? ` · ${item.court_name}` : ""}
          </Text>
          <Text className="text-body text-foreground">
            {tt(`formats.${item.format}`)} · {tt(`brackets.${item.bracket_type}`)} ·{" "}
            {tt("levelRange", { min: item.level_min, max: item.level_max })}
          </Text>
          <View className="flex-row flex-wrap items-center gap-2">
            <StatusChip tone={tournamentTone(item.status)} label={tt(`statuses.${item.status}`)} />
            {item.my_entry_status ? (
              <StatusChip
                tone={entryTone(item.my_entry_status)}
                label={tt(`entryStatuses.${item.my_entry_status}`)}
              />
            ) : null}
            <Text className="text-caption text-muted">
              {tt("entries", { count: item.entry_count, max: item.max_entries })}
            </Text>
          </View>
          {item.status === "registration_open" && !item.my_entry_status ? (
            <View className="pt-2">
              <Button
                testID="tournament-card-register"
                onPress={() => router.push(`/tournament/${item.id}`)}
              >
                {t("register")}
              </Button>
            </View>
          ) : null}
        </Pressable>
      )}
    />
  );
}
