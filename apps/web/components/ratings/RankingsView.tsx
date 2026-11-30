"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  LEADERBOARD_PAGE_SIZE,
  RATING_CITIES,
  RATING_DISCIPLINES,
  RATING_LEVEL_BANDS,
  RATING_MIN_MATCHES,
  fetchLeaderboard,
  type LeaderboardRow,
  type RatingDiscipline,
  type RatingLevelBand,
} from "@bsn/core";
import { Button, EmptyState, Heading, Screen, Text } from "@bsn/ui/web";
import { useTranslation } from "@bsn/i18n";
import { getBrowserClient } from "../../lib/supabase/browser";
import { SelectField } from "../ui/SelectField";

const BAND_KEY = {
  all: "levelAll",
  beginner: "levelBeginner",
  intermediate: "levelIntermediate",
  advanced: "levelAdvanced",
} as const;

// Tighter side padding below sm, none on the outer edges, so the five columns fit 320 px in English
// (LG-9, ITA-221); the wrapper scrolls the table, not the page, if a long name still needs more.
const cell = "px-1 py-2 first:pl-0 last:pr-0 sm:px-2 sm:first:pl-2 sm:last:pr-2";

export function RankingsView({ defaultProvince }: { defaultProvince: string | null }) {
  const { t } = useTranslation("ratings");
  const [province, setProvince] = useState(
    RATING_CITIES.some((c) => c.code === defaultProvince) ? defaultProvince! : "01",
  );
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
        const page = await fetchLeaderboard(getBrowserClient(), {
          province,
          discipline,
          band,
          offset,
        });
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
    void load(0);
  }, [load]);

  const cityLabel = (key: string) => t(`city${key}` as "cityHN");
  return (
    <Screen>
      <Heading level={1}>{t("title")}</Heading>
      <Text>{t("subtitle")}</Text>
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-body">
          {t("city")}
          <SelectField
            value={province}
            data-testid="rankings-city"
            onChange={(e) => setProvince(e.target.value)}
          >
            {RATING_CITIES.map((c) => (
              <option key={c.code} value={c.code}>
                {cityLabel(c.key)}
              </option>
            ))}
          </SelectField>
        </label>
        <label className="flex flex-col gap-1 text-body">
          {t("discipline")}
          <SelectField
            value={discipline}
            data-testid="rankings-discipline"
            onChange={(e) => setDiscipline(e.target.value as RatingDiscipline)}
          >
            {RATING_DISCIPLINES.map((d) => (
              <option key={d} value={d}>
                {t(d)}
              </option>
            ))}
          </SelectField>
        </label>
        <label className="flex flex-col gap-1 text-body">
          {t("level")}
          <SelectField
            value={band}
            data-testid="rankings-level"
            onChange={(e) => setBand(e.target.value as RatingLevelBand)}
          >
            {RATING_LEVEL_BANDS.map((b) => (
              <option key={b.key} value={b.key}>
                {t(BAND_KEY[b.key])}
              </option>
            ))}
          </SelectField>
        </label>
      </div>
      <Text>{t("rule", { min: RATING_MIN_MATCHES })}</Text>
      {failed ? (
        <p role="alert" className="text-body">
          {t("loadError")}
        </p>
      ) : rows.length === 0 && !loading ? (
        <EmptyState title={t("empty", { min: RATING_MIN_MATCHES })} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-body tabular-nums" data-testid="leaderboard">
            <thead>
              <tr className="border-b border-border text-left">
                <th className={cell}>{t("rank")}</th>
                <th className={cell}>{t("player")}</th>
                <th className={`${cell} text-right`}>{t("rating")}</th>
                <th className={`${cell} text-right`}>{t("matches")}</th>
                <th className={`${cell} text-right`}>{t("wins")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.user_id}
                  className="border-b border-border"
                  data-testid="leaderboard-row"
                >
                  <td className={`${cell} font-bold`}>{r.rank}</td>
                  <td className={cell}>
                    <Link href={`/players/${r.user_id}`} className="font-semibold text-primary">
                      {r.display_name ?? "?"}
                    </Link>
                  </td>
                  <td className={`${cell} text-right font-semibold`}>{r.rating}</td>
                  <td className={`${cell} text-right`}>{r.matches_played}</td>
                  <td className={`${cell} text-right`}>{r.wins}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {more ? (
        <Button onPress={() => void load(rows.length)} testID="rankings-more">
          {t("loadMore")}
        </Button>
      ) : null}
    </Screen>
  );
}
