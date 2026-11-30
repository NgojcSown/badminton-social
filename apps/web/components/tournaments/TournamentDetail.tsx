"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  MIN_ENTRIES,
  entryLabel,
  fetchEntries,
  fetchMatches,
  fetchStandings,
  getTournament,
  isEntryPlayer,
  openTournamentRegistration,
  registerForTournament,
  respondTournamentPartner,
  reviewTournamentEntry,
  roundKind,
  searchPlayers,
  startTournament,
  subscribeToTournament,
  withdrawTournamentEntry,
  type GroupStanding,
  type PlayerHit,
  type Tournament,
  type TournamentEntry,
  type TournamentMatch,
} from "@bsn/core";
import { Button, EmptyState, Heading, Screen, Text, TextInput } from "@bsn/ui/web";
import { formatDate, normalizeLocale, useTranslation } from "@bsn/i18n";
import { getBrowserClient } from "../../lib/supabase/browser";
import { MatchCard, cardClass, type T } from "./shared";

export function TournamentDetail({
  tournamentId,
  userId,
}: {
  tournamentId: string;
  userId: string;
}) {
  const { t, i18n } = useTranslation("tournaments");
  const tt = t as unknown as T;
  const client = getBrowserClient();
  const [tour, setTour] = useState<Tournament | null | undefined>(undefined);
  const [entries, setEntries] = useState<TournamentEntry[]>([]);
  const [matches, setMatches] = useState<TournamentMatch[]>([]);
  const [standings, setStandings] = useState<GroupStanding[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const row = await getTournament(client, tournamentId);
    setTour(row);
    if (!row) return;
    setEntries(await fetchEntries(client, tournamentId));
    setMatches(await fetchMatches(client, tournamentId));
    setStandings(await fetchStandings(client, tournamentId));
  }, [client, tournamentId]);
  useEffect(() => {
    void load();
    return subscribeToTournament(client, tournamentId, () => void load());
  }, [client, tournamentId, load]);

  const byId = useMemo(() => new Map(entries.map((e) => [e.id, e])), [entries]);

  if (tour === undefined) return <Screen>…</Screen>;
  if (tour === null) {
    return (
      <Screen>
        <EmptyState title={t("error.not_found")} />
      </Screen>
    );
  }

  const isOrganiser = tour.organiser_id === userId;
  const myEntry = entries.find(
    (e) => isEntryPlayer(e, userId) && ["invited", "pending", "approved"].includes(e.status),
  );
  const approved = entries.filter((e) => e.status === "approved");
  const pending = entries.filter((e) => e.status === "pending");
  const champion = tour.champion_entry_id ? byId.get(tour.champion_entry_id) : undefined;
  const groupMatches = matches.filter((m) => m.stage === "group");
  const knockout = matches.filter((m) => m.stage === "knockout");
  const lastRound = Math.max(0, ...knockout.map((m) => m.round));
  const groupNos = [...new Set(groupMatches.map((m) => m.group_no ?? 0))].sort((a, b) => a - b);

  async function act(p: Promise<{ ok: boolean; error?: string }>) {
    const r = await p;
    if (!r.ok) setError(r.error ?? "unknown");
    else setError(null);
    await load();
  }

  const matchProps = {
    entries: byId,
    userId,
    isOrganiser,
    tournamentStatus: tour.status,
    locale: i18n.language,
    t: tt,
    onChanged: () => void load(),
  };

  return (
    <Screen>
      <Heading level={1}>{tour.name}</Heading>
      <Text variant="muted">
        {t(`statuses.${tour.status}`)} · {t(`formats.${tour.format}`)} ·{" "}
        {t(`brackets.${tour.bracket_type}`)} ·{" "}
        {t("levelRange", { min: tour.level_min, max: tour.level_max })}
      </Text>
      <Text variant="muted">
        {formatDate(tour.starts_on, normalizeLocale(i18n.language))}
        {tour.ends_on !== tour.starts_on
          ? ` → ${formatDate(tour.ends_on, normalizeLocale(i18n.language))}`
          : ""}{" "}
        · {t("entries", { count: approved.length + pending.length, max: tour.max_entries })}
      </Text>
      {tour.description ? <Text>{tour.description}</Text> : null}
      {champion ? (
        <div className={`${cardClass} border-primary`} data-testid="champion">
          <Text variant="caption">🏆 {t("champion")}</Text>
          <Heading level={2}>{entryLabel(champion)}</Heading>
        </div>
      ) : null}
      {error ? (
        <p role="alert" className="text-caption text-danger" data-testid="tournament-error">
          {tt(`error.${error}`)}
        </p>
      ) : null}

      {isOrganiser && tour.status === "draft" ? (
        <div>
          <Button
            onPress={() => void act(openTournamentRegistration(client, tour.id))}
            testID="open-registration"
          >
            {t("openRegistration")}
          </Button>
        </div>
      ) : null}
      {isOrganiser && tour.status === "registration_open" ? (
        <div className="flex flex-col gap-1">
          <Button
            disabled={approved.length < MIN_ENTRIES[tour.bracket_type]}
            onPress={() => void act(startTournament(client, tour))}
            testID="generate-bracket"
          >
            {t("generate")}
          </Button>
          <Text variant="caption">
            {t("generateHint", { min: MIN_ENTRIES[tour.bracket_type] })}
          </Text>
        </div>
      ) : null}

      {tour.status === "registration_open" ? (
        myEntry ? (
          <div className={cardClass} data-testid="my-entry">
            <Text>{t(`entryStatuses.${myEntry.status}`)}</Text>
            <div className="flex gap-2">
              {myEntry.status === "invited" && myEntry.player2_id === userId ? (
                <>
                  <Button
                    onPress={() => void act(respondTournamentPartner(client, myEntry.id, true))}
                    testID="accept-partner"
                  >
                    {t("acceptPartner")}
                  </Button>
                  <Button
                    variant="secondary"
                    onPress={() => void act(respondTournamentPartner(client, myEntry.id, false))}
                  >
                    {t("declinePartner")}
                  </Button>
                </>
              ) : null}
              <Button
                variant="secondary"
                onPress={() => void act(withdrawTournamentEntry(client, myEntry.id))}
                testID="withdraw-entry"
              >
                {t("withdraw")}
              </Button>
            </div>
          </div>
        ) : (
          <RegisterBox tour={tour} userId={userId} onDone={load} setError={setError} t={tt} />
        )
      ) : myEntry ? (
        <Text variant="caption">{t(`entryStatuses.${myEntry.status}`)}</Text>
      ) : null}

      {isOrganiser && pending.length > 0 ? (
        <section className="flex flex-col gap-2" aria-label={t("pendingEntries")}>
          <Heading level={2}>{t("pendingEntries")}</Heading>
          <ul className="flex flex-col gap-2" data-testid="pending-entries">
            {pending.map((e) => (
              <li
                key={e.id}
                className={`${cardClass} sm:flex-row sm:items-center sm:justify-between`}
              >
                <span>{entryLabel(e)}</span>
                <span className="flex gap-2">
                  <Button
                    onPress={() => void act(reviewTournamentEntry(client, e.id, true))}
                    testID="approve-entry"
                  >
                    {t("approve")}
                  </Button>
                  <Button
                    variant="secondary"
                    onPress={() => void act(reviewTournamentEntry(client, e.id, false))}
                  >
                    {t("reject")}
                  </Button>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="flex flex-col gap-2" aria-label={t("entriesTitle")}>
        <Heading level={2}>{t("entriesTitle")}</Heading>
        {approved.length === 0 ? <Text variant="muted">{t("noEntries")}</Text> : null}
        <ol className="flex flex-col gap-1" data-testid="entry-list">
          {approved.map((e) => (
            <li key={e.id} className="text-body">
              {e.seed ? `${e.seed}. ` : ""}
              {entryLabel(e)}
            </li>
          ))}
        </ol>
      </section>

      {groupNos.length > 0 ? (
        <section className="flex flex-col gap-4" aria-label={t("groupStage")}>
          <Heading level={2}>{t("groupStage")}</Heading>
          {groupNos.map((g) => (
            <div key={g} className="flex flex-col gap-2" data-testid={`group-${g}`}>
              <Heading level={3}>{t("group", { n: g })}</Heading>
              <StandingsTable
                rows={standings.filter((s) => s.group_no === g)}
                entries={byId}
                t={tt}
              />
              <ul className="grid gap-2 md:grid-cols-2">
                {groupMatches
                  .filter((m) => m.group_no === g)
                  .map((m) => (
                    <MatchCard key={m.id} match={m} {...matchProps} />
                  ))}
              </ul>
            </div>
          ))}
        </section>
      ) : null}

      {knockout.length > 0 ? (
        <section className="flex flex-col gap-3" aria-label={t("knockout")} data-testid="bracket">
          <Heading level={2}>{t("knockout")}</Heading>
          <div className="grid gap-4 md:auto-cols-fr md:grid-flow-col">
            {Array.from({ length: lastRound }, (_, i) => i + 1)
              .filter((r) => knockout.some((m) => m.round === r))
              .map((r) => {
                const kind = roundKind(r, lastRound);
                return (
                  <div key={r} className="flex flex-col gap-2" data-testid={`round-${r}`}>
                    <Heading level={3}>
                      {kind ? t(`roundNames.${kind}`) : t("round", { n: r })}
                    </Heading>
                    <ul className="flex flex-col gap-2">
                      {knockout
                        .filter((m) => m.round === r)
                        .map((m) => (
                          <MatchCard key={m.id} match={m} {...matchProps} />
                        ))}
                    </ul>
                  </div>
                );
              })}
          </div>
        </section>
      ) : null}

      <Link href="/tournaments" className="inline-flex min-h-touch items-center text-primary">
        ← {t("title")}
      </Link>
    </Screen>
  );
}

function StandingsTable({
  rows,
  entries,
  t,
}: {
  rows: GroupStanding[];
  entries: Map<string, TournamentEntry>;
  t: T;
}) {
  if (rows.length === 0) return null;
  const sorted = [...rows].sort((a, b) => a.rank - b.rank);
  return (
    <table className="w-full text-left text-caption" data-testid="standings">
      <thead>
        <tr>
          {(["rank", "team", "played", "wins", "gd", "pd"] as const).map((c) => (
            <th key={c} className="py-1 pr-2 font-semibold">
              {t(`standingCols.${c}`)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {sorted.map((r) => {
          const e = entries.get(r.entry_id);
          return (
            <tr key={r.entry_id} className="border-t border-border">
              <td className="py-1 pr-2">{r.rank}</td>
              <td className="py-1 pr-2">{e ? entryLabel(e) : "?"}</td>
              <td className="py-1 pr-2">{r.played}</td>
              <td className="py-1 pr-2">{r.wins}</td>
              <td className="py-1 pr-2">{r.game_diff}</td>
              <td className="py-1 pr-2">{r.point_diff}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function RegisterBox({
  tour,
  userId,
  onDone,
  setError,
  t,
}: {
  tour: Tournament;
  userId: string;
  onDone: () => Promise<void>;
  setError: (e: string | null) => void;
  t: T;
}) {
  const client = getBrowserClient();
  const pairs = tour.format !== "singles";
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<PlayerHit[] | null>(null);
  const [partner, setPartner] = useState<PlayerHit | null>(null);

  async function register() {
    const r = await registerForTournament(client, tour.id, partner?.id);
    if (!r.ok) return setError(r.error === "validation" ? "level" : r.error);
    setError(null);
    await onDone();
  }
  return (
    <div className={cardClass} data-testid="register-box">
      {pairs ? (
        <>
          <TextInput
            label={t("partner")}
            value={query}
            onChangeText={setQuery}
            testID="partner-search"
          />
          <div>
            <Button
              variant="secondary"
              onPress={() => void searchPlayers(client, query, userId).then(setHits)}
              testID="partner-search-button"
            >
              {t("partnerSearch")}
            </Button>
          </div>
          {hits && hits.length === 0 ? <Text variant="caption">{t("partnerNone")}</Text> : null}
          <ul className="flex flex-col gap-1">
            {(hits ?? []).map((h) => (
              <li key={h.id}>
                <button
                  type="button"
                  data-testid="partner-hit"
                  className={`min-h-touch rounded-md px-3 text-left text-body ${partner?.id === h.id ? "bg-primary text-primary-foreground" : "bg-secondary"}`}
                  onClick={() => setPartner(h)}
                >
                  {h.display_name} {h.skill_level ? `(${h.skill_level})` : ""}
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      <div>
        <Button
          disabled={pairs && !partner}
          onPress={() => void register()}
          testID="register-tournament"
        >
          {pairs ? t("registerPair") : t("register")}
        </Button>
      </div>
    </div>
  );
}
