import { useCallback, useMemo, useState } from "react";
import { ScrollView, Text, TextInput, View } from "react-native";
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import {
  MIN_ENTRIES,
  enterTournamentScore,
  entryLabel,
  fetchEntries,
  fetchMatches,
  fetchStandings,
  getTournament,
  isEntryPlayer,
  matchAction,
  registerForTournament,
  respondTournamentPartner,
  respondTournamentScore,
  reviewTournamentEntry,
  roundKind,
  searchPlayers,
  startTournament,
  validateTournamentGames,
  withdrawTournamentEntry,
  type GroupStanding,
  type MatchGameScore,
  type PlayerHit,
  type Tournament,
  type TournamentEntry,
  type TournamentMatch,
} from "@bsn/core";
import { Button, EmptyState, StatusChip } from "@bsn/ui/native";
import { entryTone, matchTone, tournamentTone } from "../../lib/status-tone";
import { useTranslation } from "@bsn/i18n";
import { formatStartsOn } from "../../lib/tournament-format";
import { useSession } from "../../lib/auth";
import { supabase } from "../../lib/supabase";

type T = (key: string, opts?: Record<string, unknown>) => string;

function Rank({ n }: { n: number }) {
  return (
    <View className="h-8 w-8 items-center justify-center rounded-full border border-primary bg-card">
      <Text className="text-caption font-bold text-primary">{n}</Text>
    </View>
  );
}

function ScoreForm({ t, onSubmit }: { t: T; onSubmit: (g: MatchGameScore[]) => Promise<void> }) {
  const [vals, setVals] = useState<string[][]>([
    ["", ""],
    ["", ""],
    ["", ""],
  ]);
  const [third, setThird] = useState(false);
  const [error, setError] = useState(false);
  async function submit() {
    const rows = vals.slice(0, third ? 3 : 2);
    const games = rows.map(([a, b]) => ({ a: Number(a), b: Number(b) }));
    if (rows.some(([a, b]) => a === "" || b === "") || validateTournamentGames(games)) {
      return setError(true);
    }
    setError(false);
    await onSubmit(games);
  }
  return (
    <View className="gap-2">
      {vals.slice(0, third ? 3 : 2).map((row, i) => (
        <View key={i} className="flex-row items-center gap-2">
          <Text className="w-16 text-caption text-muted">{t("game", { n: i + 1 })}</Text>
          {[0, 1].map((side) => (
            <TextInput
              key={side}
              testID={`score-${i + 1}-${side === 0 ? "a" : "b"}`}
              accessibilityLabel={`${t("game", { n: i + 1 })} ${side === 0 ? "A" : "B"}`}
              keyboardType="number-pad"
              maxLength={2}
              value={row[side]}
              onChangeText={(v) =>
                setVals((prev) =>
                  prev.map((r, ri) =>
                    ri === i ? r.map((c, ci) => (ci === side ? v.replace(/\D/g, "") : c)) : r,
                  ),
                )
              }
              className="min-h-touch w-20 rounded-full border border-control bg-card px-4 text-body text-foreground"
            />
          ))}
        </View>
      ))}
      {third ? null : (
        <Text className="text-caption text-primary underline" onPress={() => setThird(true)}>
          {t("addGame")}
        </Text>
      )}
      {error ? (
        <Text accessibilityRole="alert" className="text-caption text-danger">
          {t("error.score")}
        </Text>
      ) : null}
      <Button onPress={() => void submit()} testID="score-submit">
        {t("submitScore")}
      </Button>
    </View>
  );
}

export default function TournamentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, i18n } = useTranslation("tournaments");
  const locale = i18n.language === "vi" ? "vi" : "en";
  const tt = t as unknown as T;
  const router = useRouter();
  const userId = useSession()?.user.id ?? null;
  const [tour, setTour] = useState<Tournament | null | undefined>(undefined);
  const [entries, setEntries] = useState<TournamentEntry[]>([]);
  const [matches, setMatches] = useState<TournamentMatch[]>([]);
  const [standings, setStandings] = useState<GroupStanding[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [scoring, setScoring] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<PlayerHit[] | null>(null);
  const [partner, setPartner] = useState<PlayerHit | null>(null);

  const load = useCallback(async () => {
    const row = await getTournament(supabase, id);
    setTour(row);
    if (!row) return;
    setEntries(await fetchEntries(supabase, id));
    setMatches(await fetchMatches(supabase, id));
    setStandings(await fetchStandings(supabase, id));
  }, [id]);
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );
  const byId = useMemo(() => new Map(entries.map((e) => [e.id, e])), [entries]);

  if (tour === undefined || !userId) return null;
  if (tour === null) return <EmptyState title={t("error.not_found")} />;

  const isOrganiser = tour.organiser_id === userId;
  const myEntry = entries.find(
    (e) => isEntryPlayer(e, userId) && ["invited", "pending", "approved"].includes(e.status),
  );
  const approved = entries.filter((e) => e.status === "approved");
  const pending = entries.filter((e) => e.status === "pending");
  const champion = tour.champion_entry_id ? byId.get(tour.champion_entry_id) : undefined;
  const pairs = tour.format !== "singles";
  const lastRound = Math.max(
    0,
    ...matches.filter((m) => m.stage === "knockout").map((m) => m.round),
  );
  const groupNos = [
    ...new Set(matches.filter((m) => m.stage === "group").map((m) => m.group_no ?? 0)),
  ].sort((a, b) => a - b);

  async function run(p: Promise<{ ok: boolean; error?: string }>) {
    const r = await p;
    setError(r.ok ? null : r.error === "validation" ? "level" : (r.error ?? "unknown"));
    await load();
  }
  const label = (entry: string | null, src: { group: number; rank: number } | null): string => {
    const e = entry ? byId.get(entry) : undefined;
    return e
      ? entryLabel(e)
      : src
        ? tt("qualifier", { rank: src.rank, group: src.group })
        : tt("tbd");
  };
  const when = (iso: string) =>
    new Intl.DateTimeFormat(i18n.language === "vi" ? "vi-VN" : "en-GB", {
      timeZone: "Asia/Ho_Chi_Minh",
      weekday: "short",
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));

  const renderMatch = (m: TournamentMatch) => {
    const action = matchAction(m, byId, userId, isOrganiser, tour.status);
    return (
      <View
        key={m.id}
        testID="tournament-match"
        className="gap-1 rounded-card border border-border bg-card p-3"
      >
        <Text
          className={`text-body ${m.winner_entry_id && m.winner_entry_id === m.entry_a ? "font-bold" : ""} text-foreground`}
        >
          {label(m.entry_a, m.src_a)}
        </Text>
        <Text className="text-caption text-muted">vs</Text>
        <Text
          className={`text-body ${m.winner_entry_id && m.winner_entry_id === m.entry_b ? "font-bold" : ""} text-foreground`}
        >
          {label(m.entry_b, m.src_b)}
        </Text>
        {m.games.length > 0 ? (
          <Text className="text-caption text-muted">
            {m.games.map((g) => `${g.a}–${g.b}`).join(" · ")}
          </Text>
        ) : null}
        <StatusChip tone={matchTone(m.status)} label={tt(`matchStatuses.${m.status}`)} />
        {m.scheduled_at || m.court_label ? (
          <Text className="text-caption text-muted">
            {[m.scheduled_at ? when(m.scheduled_at) : "", m.court_label ?? ""]
              .filter(Boolean)
              .join(" · ")}
          </Text>
        ) : null}
        {action === "wait" ? (
          <Text className="text-caption text-muted">{t("waitingOpponent")}</Text>
        ) : null}
        {m.status === "disputed" ? (
          <Text className="text-caption text-muted">{t("disputedNote")}</Text>
        ) : null}
        {action === "enter" && scoring !== m.id ? (
          <Button onPress={() => setScoring(m.id)} testID="enter-score">
            {m.status === "awaiting_confirmation" ? t("editScore") : t("enterScore")}
          </Button>
        ) : null}
        {action === "confirm" ? (
          <View className="flex-row gap-2">
            <Button
              onPress={() => void run(respondTournamentScore(supabase, m.id, true))}
              testID="confirm-score"
            >
              {t("confirmScore")}
            </Button>
            <Button
              variant="secondary"
              onPress={() => void run(respondTournamentScore(supabase, m.id, false))}
              testID="dispute-score"
            >
              {t("disputeScore")}
            </Button>
          </View>
        ) : null}
        {scoring === m.id ? (
          <ScoreForm
            t={tt}
            onSubmit={async (games) => {
              const r = await enterTournamentScore(supabase, m.id, games);
              setError(r.ok ? null : r.error === "validation" ? "score" : r.error);
              if (r.ok) setScoring(null);
              await load();
            }}
          />
        ) : null}
        {action === "resolve" ? (
          <Text className="text-caption text-muted">{t("resolveScore")} (web)</Text>
        ) : null}
      </View>
    );
  };

  return (
    <ScrollView className="flex-1 bg-canvas" contentContainerClassName="gap-4 p-4">
      <Stack.Screen options={{ title: tour.name }} />
      <View
        className="gap-2 rounded-card border border-border bg-card p-4"
        testID="tournament-info"
      >
        <Text className="text-h2 font-bold text-foreground" accessibilityRole="header">
          {tour.name}
        </Text>
        <StatusChip tone={tournamentTone(tour.status)} label={tt(`statuses.${tour.status}`)} />
        <Text className="text-body text-muted">
          {tt(`formats.${tour.format}`)} · {tt(`brackets.${tour.bracket_type}`)} ·{" "}
          {tt("levelRange", { min: tour.level_min, max: tour.level_max })}
        </Text>
        <Text className="text-body text-muted">
          {formatStartsOn(tour.starts_on, locale)} ·{" "}
          {tt("entries", { count: approved.length + pending.length, max: tour.max_entries })}
        </Text>
        {tour.description ? (
          <Text className="text-body text-foreground">{tour.description}</Text>
        ) : null}
        <Button variant="secondary" testID="view-rankings" onPress={() => router.push("/rankings")}>
          {t("viewRankings")}
        </Button>
      </View>
      {champion ? (
        <View testID="champion" className="gap-1 rounded-card border border-primary bg-card p-4">
          <Text className="text-caption text-muted">🏆 {t("champion")}</Text>
          <Text className="text-h3 font-bold text-foreground">{entryLabel(champion)}</Text>
        </View>
      ) : null}
      {error ? (
        <Text accessibilityRole="alert" className="text-caption text-danger">
          {tt(`error.${error}`)}
        </Text>
      ) : null}

      {isOrganiser && tour.status === "registration_open" ? (
        <View className="gap-1">
          <Button
            disabled={approved.length < MIN_ENTRIES[tour.bracket_type]}
            onPress={() => void run(startTournament(supabase, tour))}
            testID="generate-bracket"
          >
            {t("generate")}
          </Button>
          <Text className="text-caption text-muted">
            {tt("generateHint", { min: MIN_ENTRIES[tour.bracket_type] })}
          </Text>
        </View>
      ) : null}

      {tour.status === "registration_open" ? (
        myEntry ? (
          <View className="gap-2 rounded-card border border-border bg-card p-3" testID="my-entry">
            <StatusChip
              tone={entryTone(myEntry.status)}
              label={tt(`entryStatuses.${myEntry.status}`)}
            />
            {myEntry.status === "invited" && myEntry.player2_id === userId ? (
              <View className="flex-row gap-2">
                <Button
                  onPress={() => void run(respondTournamentPartner(supabase, myEntry.id, true))}
                  testID="accept-partner"
                >
                  {t("acceptPartner")}
                </Button>
                <Button
                  variant="secondary"
                  onPress={() => void run(respondTournamentPartner(supabase, myEntry.id, false))}
                >
                  {t("declinePartner")}
                </Button>
              </View>
            ) : null}
            <Button
              variant="secondary"
              onPress={() => void run(withdrawTournamentEntry(supabase, myEntry.id))}
              testID="withdraw-entry"
            >
              {t("withdraw")}
            </Button>
          </View>
        ) : (
          <View
            className="gap-2 rounded-card border border-border bg-card p-3"
            testID="register-box"
          >
            {pairs ? (
              <>
                <Text className="text-body text-foreground">{t("partner")}</Text>
                <TextInput
                  testID="partner-search"
                  accessibilityLabel={t("partner")}
                  value={query}
                  onChangeText={setQuery}
                  className="min-h-touch rounded-full border border-control bg-card px-4 text-body text-foreground"
                />
                <Button
                  variant="secondary"
                  onPress={() => void searchPlayers(supabase, query, userId).then(setHits)}
                >
                  {t("partnerSearch")}
                </Button>
                {hits && hits.length === 0 ? (
                  <Text className="text-caption text-muted">{t("partnerNone")}</Text>
                ) : null}
                {(hits ?? []).map((h) => (
                  <Button
                    key={h.id}
                    variant={partner?.id === h.id ? "primary" : "secondary"}
                    onPress={() => setPartner(h)}
                  >
                    {`${h.display_name ?? ""} ${h.skill_level ? `(${h.skill_level})` : ""}`}
                  </Button>
                ))}
              </>
            ) : null}
            <Button
              disabled={pairs && !partner}
              onPress={() => void run(registerForTournament(supabase, tour.id, partner?.id))}
              testID="register-tournament"
            >
              {pairs ? t("registerPair") : t("register")}
            </Button>
          </View>
        )
      ) : myEntry ? (
        <StatusChip
          tone={entryTone(myEntry.status)}
          label={tt(`entryStatuses.${myEntry.status}`)}
        />
      ) : null}

      {isOrganiser && pending.length > 0 ? (
        <View className="gap-2">
          <Text className="text-h3 font-bold text-foreground">{t("pendingEntries")}</Text>
          {pending.map((e) => (
            <View key={e.id} className="gap-2 rounded-card border border-border bg-card p-3">
              <Text className="text-body text-foreground">{entryLabel(e)}</Text>
              <View className="flex-row gap-2">
                <Button
                  onPress={() => void run(reviewTournamentEntry(supabase, e.id, true))}
                  testID="approve-entry"
                >
                  {t("approve")}
                </Button>
                <Button
                  variant="secondary"
                  onPress={() => void run(reviewTournamentEntry(supabase, e.id, false))}
                >
                  {t("reject")}
                </Button>
              </View>
            </View>
          ))}
        </View>
      ) : null}

      <View className="gap-2" testID="entries">
        <Text className="text-h3 font-bold text-foreground" accessibilityRole="header">
          {t("entriesTitle")}
        </Text>
        {approved.length === 0 ? (
          <Text className="text-body text-muted">{t("noEntries")}</Text>
        ) : (
          <View className="rounded-card border border-border bg-card px-3">
            {approved.map((e, i) => (
              <View
                key={e.id}
                className={`min-h-touch flex-row items-center gap-3 py-2 ${i > 0 ? "border-t border-border" : ""}`}
              >
                {e.seed ? <Rank n={e.seed} /> : null}
                <Text className="flex-1 text-body text-foreground">{entryLabel(e)}</Text>
              </View>
            ))}
          </View>
        )}
      </View>

      {groupNos.map((g) => (
        <View key={g} className="gap-2" testID={`group-${g}`}>
          <Text className="text-h3 font-bold text-foreground">
            {t("groupStage")} · {tt("group", { n: g })}
          </Text>
          <View className="rounded-card border border-border bg-card px-3">
            {[...standings.filter((s) => s.group_no === g)]
              .sort((a, b) => a.rank - b.rank)
              .map((s, i) => (
                <View
                  key={s.entry_id}
                  className={`min-h-touch flex-row items-center gap-3 py-2 ${i > 0 ? "border-t border-border" : ""}`}
                >
                  <Rank n={s.rank} />
                  <Text className="flex-1 text-body text-foreground">
                    {byId.get(s.entry_id) ? entryLabel(byId.get(s.entry_id)!) : "?"}
                  </Text>
                  <Text className="text-caption text-muted">
                    {s.wins}/{s.played} · {s.game_diff >= 0 ? "+" : ""}
                    {s.game_diff}
                  </Text>
                </View>
              ))}
          </View>
          {matches.filter((m) => m.stage === "group" && m.group_no === g).map(renderMatch)}
        </View>
      ))}

      {lastRound > 0 ? (
        <View className="gap-2" testID="bracket">
          <Text className="text-h3 font-bold text-foreground">{t("knockout")}</Text>
          {Array.from({ length: lastRound }, (_, i) => i + 1).map((r) => {
            const list = matches.filter((m) => m.stage === "knockout" && m.round === r);
            if (list.length === 0) return null;
            const kind = roundKind(r, lastRound);
            return (
              <View key={r} className="gap-2">
                <Text className="text-body font-semibold text-foreground">
                  {kind ? tt(`roundNames.${kind}`) : tt("round", { n: r })}
                </Text>
                {list.map(renderMatch)}
              </View>
            );
          })}
        </View>
      ) : null}
    </ScrollView>
  );
}
