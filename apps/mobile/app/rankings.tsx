import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Image, Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import {
  LEADERBOARD_PAGE_SIZE,
  RATING_CITIES,
  RATING_DISCIPLINES,
  RATING_LEVEL_BANDS,
  RATING_MIN_MATCHES,
  avatarUrl,
  fetchLeaderboard,
  type LeaderboardRow,
  type RatingDiscipline,
  type RatingLevelBand,
} from "@bsn/core";
import { Avatar, Button, EmptyState } from "@bsn/ui/native";
import { useTranslation } from "@bsn/i18n";
import { supabase } from "../lib/supabase";

type T = (key: string, opts?: Record<string, unknown>) => string;

const BAND_KEY = {
  all: "levelAll",
  beginner: "levelBeginner",
  intermediate: "levelIntermediate",
  advanced: "levelAdvanced",
} as const;

function Chip({
  label,
  selected,
  onPress,
  testID,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  testID: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      testID={testID}
      onPress={onPress}
      className={`min-h-touch justify-center rounded-full border px-3 ${selected ? "border-primary bg-primary" : "border-control bg-card"}`}
    >
      <Text
        className={`text-body font-semibold ${selected ? "text-primary-foreground" : "text-foreground"}`}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export default function RankingsScreen() {
  const { t } = useTranslation("ratings");
  const { t: tFeed } = useTranslation("feed");
  const tt = t as unknown as T;
  const router = useRouter();
  const [province, setProvince] = useState<string>("01");
  const [discipline, setDiscipline] = useState<RatingDiscipline>("singles");
  const [band, setBand] = useState<RatingLevelBand>("all");
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [more, setMore] = useState(false);

  const load = useCallback(
    async (offset: number) => {
      setLoading(true);
      setFailed(false);
      try {
        const page = await fetchLeaderboard(supabase, { province, discipline, band, offset });
        setRows((prev) => (offset === 0 ? page : [...prev, ...page]));
        setMore(page.length === LEADERBOARD_PAGE_SIZE);
      } catch {
        setFailed(true);
      } finally {
        setLoading(false);
      }
    },
    [province, discipline, band],
  );
  useEffect(() => {
    setRows([]);
    void load(0);
  }, [load]);

  const header = (
    <View className="gap-2 pb-2">
      <Text className="text-body text-muted">{t("rule", { min: RATING_MIN_MATCHES })}</Text>
      <View className="flex-row flex-wrap gap-2">
        {RATING_CITIES.map((c) => (
          <Chip
            key={c.code}
            label={tt(`city${c.key}`)}
            selected={province === c.code}
            onPress={() => setProvince(c.code)}
            testID={`rankings-city-${c.key}`}
          />
        ))}
      </View>
      <View className="flex-row flex-wrap gap-2">
        {RATING_DISCIPLINES.map((d) => (
          <Chip
            key={d}
            label={tt(d)}
            selected={discipline === d}
            onPress={() => setDiscipline(d)}
            testID={`rankings-discipline-${d}`}
          />
        ))}
      </View>
      <View className="flex-row flex-wrap gap-2">
        {RATING_LEVEL_BANDS.map((b) => (
          <Chip
            key={b.key}
            label={tt(BAND_KEY[b.key])}
            selected={band === b.key}
            onPress={() => setBand(b.key)}
            testID={`rankings-level-${b.key}`}
          />
        ))}
      </View>
      {failed ? (
        <View className="gap-2">
          <Text accessibilityRole="alert" className="text-body text-danger" testID="rankings-error">
            {t("loadError")}
          </Text>
          <Button variant="secondary" onPress={() => void load(0)} testID="rankings-retry">
            {tFeed("retry")}
          </Button>
        </View>
      ) : null}
    </View>
  );

  return (
    <FlatList
      className="flex-1 bg-canvas"
      contentContainerClassName="gap-2 p-4"
      testID="leaderboard"
      ListHeaderComponent={header}
      data={failed ? [] : rows}
      keyExtractor={(r) => r.user_id}
      ListEmptyComponent={
        loading ? (
          <ActivityIndicator testID="rankings-loading" />
        ) : failed ? undefined : (
          <EmptyState title={t("empty", { min: RATING_MIN_MATCHES })} />
        )
      }
      ListFooterComponent={
        more && !failed ? (
          <Button
            variant="secondary"
            loading={loading}
            loadingLabel={t("loadMore")}
            onPress={() => void load(rows.length)}
            testID="rankings-more"
          >
            {t("loadMore")}
          </Button>
        ) : undefined
      }
      renderItem={({ item: r }) => {
        const src = avatarUrl(supabase, r.avatar_path);
        const name = r.display_name ?? "?";
        return (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${r.rank}. ${name}, ${r.rating}`}
            testID="leaderboard-row"
            onPress={() => router.push(`/player/${r.user_id}`)}
            className="min-h-touch flex-row items-center gap-3 rounded-card border border-border bg-card p-3"
          >
            <Text className="w-8 text-h3 font-bold text-foreground">{r.rank}</Text>
            {src ? (
              <Image source={{ uri: src }} className="h-10 w-10 rounded-full" />
            ) : (
              <Avatar name={name} size="md" />
            )}
            <View className="flex-1">
              <Text className="text-body font-semibold text-primary" numberOfLines={1}>
                {name}
              </Text>
              <Text className="text-caption text-muted">
                {`${t("matches")}: ${r.matches_played} · ${t("wins")}: ${r.wins}`}
              </Text>
            </View>
            <Text className="text-lead font-bold text-foreground">{r.rating}</Text>
          </Pressable>
        );
      }}
    />
  );
}
