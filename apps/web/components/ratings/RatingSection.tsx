"use client";

import { useEffect, useState } from "react";
import {
  RATING_CITIES,
  RATING_DISCIPLINES,
  RATING_MIN_MATCHES,
  fetchPlayerRating,
  fetchRatingHistory,
  fetchRecentRatedMatches,
  type PlayerRatingSummary,
  type RatedMatchRow,
  type RatingDiscipline,
  type RatingPoint,
} from "@bsn/core";
import { Heading, Text } from "@bsn/ui/web";
import { useTranslation } from "@bsn/i18n";
import { getBrowserClient } from "../../lib/supabase/browser";
import { cardClass, formatWhen } from "../clubs/shared";

function Chart({ points, label }: { points: RatingPoint[]; label: string }) {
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
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${W} ${H}`}
      className="h-16 w-60 text-primary"
      data-testid="rating-chart"
    >
      <polyline points={d} fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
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
            <Chart points={history[d] ?? []} label={t("chart", { discipline: t(d) })} />
          </div>
        );
      })}
      <Heading level={3}>{t("recent")}</Heading>
      {recent.length === 0 ? (
        <Text>{t("noRecent")}</Text>
      ) : (
        <ul className="flex flex-col gap-1" data-testid="recent-matches">
          {recent.map((m) => (
            <li
              key={m.match_id + m.discipline}
              className="flex flex-wrap items-center gap-2 text-body"
            >
              <span className={m.won ? "font-bold text-success" : "font-bold text-danger"}>
                {m.won ? t("won") : t("lost")}
              </span>
              <span>{t(m.discipline as RatingDiscipline)}</span>
              <span>{m.score}</span>
              <span>
                {m.partner_name ? `${t("with", { name: m.partner_name })} ` : ""}
                {t("against", { names: m.opponent_names.join(" & ") })}
              </span>
              <span className="text-muted-foreground">
                {m.delta >= 0 ? "+" : ""}
                {m.delta}
              </span>
              <span className="text-muted-foreground">
                {formatWhen(m.played_at, i18n.language)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
