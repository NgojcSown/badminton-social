"use client";

import { useEffect, useState } from "react";
import {
  RATING_CITIES,
  RATING_DISCIPLINES,
  RATING_MIN_MATCHES,
  fetchPlayerRating,
  fetchRatingHistory,
  fetchRecentRatedMatches,
  formatDelta,
  ratingTrend,
  type PlayerRatingSummary,
  type RatedMatchRow,
  type RatingDiscipline,
  type RatingPoint,
} from "@bsn/core";
import { Heading, Text } from "@bsn/ui/web";
import { useTranslation } from "@bsn/i18n";
import { getBrowserClient } from "../../lib/supabase/browser";
import { cardClass, formatWhen } from "../clubs/shared";

function Chart({
  points,
  label,
  summary,
}: {
  points: RatingPoint[];
  label: string;
  summary: string;
}) {
  if (points.length < 2) return null;
  const vals = points.map((p) => p.rating);
  const lo = Math.min(...vals);
  const hi = Math.max(...vals);
  const span = Math.max(hi - lo, 1);
  const W = 240;
  const H = 60;
  const d = points
    .map((p, i) => `${(i / (points.length - 1)) * W},${H - ((p.rating - lo) / span) * (H - 6) - 3}`)
    .join(" ");
  return (
    <div className="flex flex-col gap-1">
      <svg
        role="img"
        aria-label={`${label}. ${summary}`}
        viewBox={`0 0 ${W} ${H}`}
        className="h-16 w-60 max-w-full text-primary"
        data-testid="rating-chart"
      >
        <title>{`${label}. ${summary}`}</title>
        <polyline points={d} fill="none" stroke="currentColor" strokeWidth="2" />
      </svg>
      <p className="text-body text-muted" data-testid="rating-chart-summary">
        {summary}
      </p>
    </div>
  );
}

export function RatingSection({
  userId,
  provinceCode,
}: {
  userId: string;
  provinceCode: string | null;
}) {
  const { t, i18n } = useTranslation("ratings");
  const [summary, setSummary] = useState<PlayerRatingSummary[] | null>(null);
  const [recent, setRecent] = useState<RatedMatchRow[]>([]);
  const [history, setHistory] = useState<Partial<Record<RatingDiscipline, RatingPoint[]>>>({});

  useEffect(() => {
    const client = getBrowserClient();
    let live = true;
    void (async () => {
      try {
        const [s, r, hs, hd] = await Promise.all([
          fetchPlayerRating(client, userId),
          fetchRecentRatedMatches(client, userId, 10),
          fetchRatingHistory(client, userId, "singles"),
          fetchRatingHistory(client, userId, "doubles"),
        ]);
        if (live) {
          setSummary(s);
          setRecent(r);
          setHistory({ singles: hs, doubles: hd });
        }
      } catch {
        if (live) setSummary([]);
      }
    })();
    return () => {
      live = false;
    };
  }, [userId]);

  if (summary === null) return null;
  const chartSummary = (d: RatingDiscipline): string => {
    const tr = ratingTrend(history[d] ?? []);
    return tr
      ? t("chartSummaryPeak", {
          discipline: t(d),
          current: tr.current,
          peak: tr.peak,
          delta: formatDelta(tr.delta),
          count: tr.count,
        })
      : "";
  };
  const city = RATING_CITIES.find((c) => c.code === provinceCode);
  const cityName = city ? t(`city${city.key}` as "cityHN") : "";
  return (
    <section className={cardClass} data-testid="rating-section" aria-labelledby="rating-title">
      <h2 id="rating-title" className="text-h2 font-bold text-foreground">
        {t("profileTitle")}
      </h2>
      {summary.length === 0 ? <Text>{t("noRating")}</Text> : null}
      {RATING_DISCIPLINES.map((d) => {
        const s = summary.find((x) => x.discipline === d);
        if (!s) return null;
        return (
          <div key={d} className="flex flex-col gap-1" data-testid={`rating-${d}`}>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold">{t(d)}</span>
              <span className="text-lead font-bold">{s.rating}</span>
              <span className="text-muted-foreground">±{s.rd}</span>
              {s.is_provisional ? (
                <span
                  className="rounded-full bg-secondary px-2 py-0.5 text-body font-semibold text-secondary-foreground"
                  data-testid="provisional-badge"
                >
                  {t("provisional")}
                </span>
              ) : null}
            </div>
            {s.is_provisional ? (
              <Text>{t("provisionalHint", { left: RATING_MIN_MATCHES - s.matches_played })}</Text>
            ) : s.city_rank != null ? (
              <p className="text-body" data-testid="city-rank">
                {t("cityRank", { city: cityName, rank: s.city_rank, total: s.city_total })}
              </p>
            ) : null}
            <Chart
              points={history[d] ?? []}
              label={t("chart", { discipline: t(d) })}
              summary={chartSummary(d)}
            />
          </div>
        );
      })}
      <Heading level={3}>{t("recent")}</Heading>
      {recent.length === 0 ? (
        <Text>{t("noRecent")}</Text>
      ) : (
        <ul className="flex flex-col divide-y divide-border" data-testid="recent-matches">
          {recent.map((m) => (
            <li
              key={m.match_id + m.discipline}
              className="flex items-center gap-3 py-2"
              data-testid="recent-match"
              data-result={m.won ? "won" : "lost"}
            >
              <span
                className={`inline-flex min-w-16 shrink-0 items-center justify-center gap-1 rounded-full px-2 py-0.5 text-body font-bold ${m.won ? "bg-success text-success-foreground" : "bg-danger text-danger-foreground"}`}
                data-testid="match-result"
              >
                <span aria-hidden="true">{m.won ? "✓" : "✕"}</span>
                {m.won ? t("won") : t("lost")}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-body">
                  <span className="font-semibold">{m.score}</span>
                  {" · "}
                  {m.partner_name ? `${t("with", { name: m.partner_name })} ` : ""}
                  {t("against", { names: m.opponent_names.join(" & ") })}
                </span>
                <span className="truncate text-caption text-muted">
                  {t(m.discipline as RatingDiscipline)} · {formatWhen(m.played_at, i18n.language)}
                </span>
              </span>
              <span
                className={`shrink-0 text-body font-bold tabular-nums ${m.delta >= 0 ? "text-success" : "text-danger"}`}
                data-testid="match-delta"
              >
                {formatDelta(m.delta)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
