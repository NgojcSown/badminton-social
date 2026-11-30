import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import {
  RATING_CITIES,
  RATING_DISCIPLINES,
  RATING_MIN_MATCHES,
  fetchPlayerProfile,
  fetchPlayerRating,
  fetchRatingHistory,
  fetchRecentRatedMatches,
  type PlayerRatingSummary,
  type RatedMatchRow,
  type RatingDiscipline,
  type RatingPoint,
} from "@bsn/core";
import { useTranslation } from "@bsn/i18n";
import { supabase } from "../lib/supabase";
import { chartBars, formatDelta, matchesLeft } from "../lib/ratings-format";

type T = (key: string, opts?: Record<string, unknown>) => string;

function chartSummary(tt: T, d: RatingDiscipline, points: RatingPoint[]): string {
  if (points.length < 2) return "";
  const from = points[0]!.rating;
  const to = points[points.length - 1]!.rating;
  return tt("chartSummary", {
    discipline: tt(d),
    from,
    to,
    delta: formatDelta(to - from),
    count: points.length,
  });
}

function Chart({ points, label }: { points: RatingPoint[]; label: string }) {
  if (points.length < 2) return null;
  const bars = chartBars(points.map((p) => p.rating));
  return (
    <View
      accessibilityRole="image"
      accessibilityLabel={label}
      testID="rating-chart"
      className="h-12 flex-row items-end gap-0.5"
    >
      {bars.map((h, i) => (
        <View key={i} style={{ height: `${h * 100}%` }} className="flex-1 rounded-sm bg-primary" />
      ))}
    </View>
  );
}

export function RatingSection({
  userId,
  provinceCode,
}: {
  userId: string;
  /** Omit to look it up from the profile (own-profile screen). */
  provinceCode?: string | null;
}) {
  const { t, i18n } = useTranslation("ratings");
  const tt = t as unknown as T;
  const router = useRouter();
  const [data, setData] = useState<{
    summary: PlayerRatingSummary[];
    recent: RatedMatchRow[];
    history: Partial<Record<RatingDiscipline, RatingPoint[]>>;
  } | null>(null);
  const [failed, setFailed] = useState(false);
  const [looked, setLooked] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    setFailed(false);
    void (async () => {
      try {
        const [summary, recent, hs, hd] = await Promise.all([
          fetchPlayerRating(supabase, userId),
          fetchRecentRatedMatches(supabase, userId, 10),
          fetchRatingHistory(supabase, userId, "singles"),
          fetchRatingHistory(supabase, userId, "doubles"),
        ]);
        if (live) setData({ summary, recent, history: { singles: hs, doubles: hd } });
      } catch {
        if (live) setFailed(true);
      }
    })();
    if (provinceCode === undefined) {
      void fetchPlayerProfile(supabase, userId).then((p) => {
        if (live) setLooked(p?.province_code ?? null);
      });
    }
    return () => {
      live = false;
    };
  }, [userId, provinceCode]);

  const city = RATING_CITIES.find((c) => c.code === (provinceCode ?? looked));
  const cityName = city ? tt(`city${city.key}`) : "";
  const when = (iso: string) =>
    new Intl.DateTimeFormat(i18n.language === "vi" ? "vi-VN" : "en-GB", {
      timeZone: "Asia/Ho_Chi_Minh",
      day: "2-digit",
      month: "2-digit",
    }).format(new Date(iso));

  return (
    <View className="gap-2 rounded-card border border-border bg-card p-4" testID="rating-section">
      <Text accessibilityRole="header" className="text-h3 font-bold text-foreground">
        {t("profileTitle")}
      </Text>
      {failed ? (
        <Text className="text-body text-danger" testID="rating-error">
          {t("loadError")}
        </Text>
      ) : !data ? (
        <ActivityIndicator testID="rating-loading" />
      ) : (
        <>
          {data.summary.length === 0 ? (
            <Text className="text-body text-muted">{t("noRating")}</Text>
          ) : null}
          {RATING_DISCIPLINES.map((d) => {
            const s = data.summary.find((x) => x.discipline === d);
            if (!s) return null;
            return (
              <View key={d} className="gap-1" testID={`rating-${d}`}>
                <View className="flex-row flex-wrap items-center gap-2">
                  <Text className="text-body font-semibold text-foreground">{tt(d)}</Text>
                  <Text className="text-lead font-bold text-foreground">{s.rating}</Text>
                  <Text className="text-caption text-muted">±{s.rd}</Text>
                  {s.is_provisional ? (
                    <View
                      className="rounded-full bg-secondary px-2 py-0.5"
                      testID="provisional-badge"
                    >
                      <Text className="text-caption font-semibold text-secondary-foreground">
                        {t("provisional")}
                      </Text>
                    </View>
                  ) : null}
                </View>
                {s.is_provisional ? (
                  <Text className="text-caption text-muted">
                    {tt("provisionalHint", {
                      left: matchesLeft(s.matches_played, RATING_MIN_MATCHES),
                    })}
                  </Text>
                ) : s.city_rank != null ? (
                  <Text className="text-body text-foreground" testID="city-rank">
                    {tt("cityRank", { city: cityName, rank: s.city_rank, total: s.city_total })}
                  </Text>
                ) : null}
                <Text className="text-caption text-muted" testID={`chart-summary-${d}`}>
                  {chartSummary(tt, d, data.history[d] ?? [])}
                </Text>
                <Chart points={data.history[d] ?? []} label={tt("chart", { discipline: tt(d) })} />
              </View>
            );
          })}
          <Text accessibilityRole="header" className="pt-2 text-body font-bold text-foreground">
            {t("recent")}
          </Text>
          {data.recent.length === 0 ? (
            <Text className="text-body text-muted">{t("noRecent")}</Text>
          ) : (
            <View className="gap-2" testID="recent-matches">
              {data.recent.map((m) => (
                <View key={m.match_id + m.discipline} className="gap-0.5" testID="recent-match">
                  <View className="flex-row flex-wrap items-center gap-2">
                    <View
                      className={`min-w-[28px] items-center rounded-full px-2 py-0.5 ${m.won ? "bg-success" : "bg-danger"}`}
                      testID="match-result"
                    >
                      <Text className="text-caption font-bold text-primary-foreground">
                        {m.won ? "✓ " : "✗ "}
                        {m.won ? t("won") : t("lost")}
                      </Text>
                    </View>
                    <Text className="text-body text-foreground">
                      {tt(m.discipline)} · {m.score}
                    </Text>
                    <Text className="text-caption text-muted">
                      {formatDelta(m.delta)} · {when(m.played_at)}
                    </Text>
                  </View>
                  <Text className="text-caption text-muted">
                    {m.partner_name ? `${tt("with", { name: m.partner_name })} ` : ""}
                    {tt("against", { names: m.opponent_names.join(" & ") })}
                  </Text>
                </View>
              ))}
            </View>
          )}
          <Pressable
            accessibilityRole="button"
            testID="view-leaderboard"
            onPress={() => router.push("/rankings")}
            className="min-h-touch justify-center"
          >
            <Text className="text-body font-semibold text-primary">{t("viewLeaderboard")}</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}
