"use client";

import { useState } from "react";
import {
  entryLabel,
  enterTournamentScore,
  matchAction,
  resolveTournamentDispute,
  respondTournamentScore,
  scheduleTournamentMatch,
  validateTournamentGames,
  type MatchGameScore,
  type TournamentEntry,
  type TournamentMatch,
  type TournamentStatus,
} from "@bsn/core";
import { Button, Text, TextInput } from "@bsn/ui/web";
import { getBrowserClient } from "../../lib/supabase/browser";
import { cardClass, formatWhen, vnLocalToIso, type T } from "../clubs/shared";

export { cardClass, selectClass, type T } from "../clubs/shared";

export function slotLabel(
  entryId: string | null,
  src: { group: number; rank: number } | null,
  entries: Map<string, TournamentEntry>,
  t: T,
): string {
  const e = entryId ? entries.get(entryId) : undefined;
  if (e) return entryLabel(e);
  if (src) return t("qualifier", { rank: src.rank, group: src.group });
  return t("tbd");
}

/** Up to 3 games: the third is optional and shown on request. */
function ScoreForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
  t,
}: {
  initial: MatchGameScore[];
  submitLabel: string;
  onSubmit: (games: MatchGameScore[]) => Promise<string | null>;
  onCancel: () => void;
  t: T;
}) {
  const seed = (i: number, k: "a" | "b") => (initial[i] ? String(initial[i]![k]) : "");
  const [vals, setVals] = useState<string[][]>([0, 1, 2].map((i) => [seed(i, "a"), seed(i, "b")]));
  const [third, setThird] = useState(initial.length === 3);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const games = vals.slice(0, third ? 3 : 2).map(([a, b]) => ({ a: Number(a), b: Number(b) }));
    if (vals.slice(0, third ? 3 : 2).some(([a, b]) => a === "" || b === ""))
      return setError("score");
    if (validateTournamentGames(games)) return setError("score");
    setBusy(true);
    const err = await onSubmit(games);
    setBusy(false);
    if (err) setError(err);
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-2" data-testid="score-form">
      {vals.slice(0, third ? 3 : 2).map((v, i) => (
        <div key={i} className="flex items-end gap-2">
          <span className="w-16 text-caption">{t("game", { n: i + 1 })}</span>
          {[0, 1].map((side) => (
            <input
              key={side}
              type="number"
              min={0}
              max={30}
              inputMode="numeric"
              aria-label={`${t("game", { n: i + 1 })} ${side === 0 ? "A" : "B"}`}
              data-testid={`score-${i + 1}-${side === 0 ? "a" : "b"}`}
              className="min-h-touch w-20 rounded-input border border-control bg-background px-2 text-body"
              value={v[side]}
              onChange={(e) =>
                setVals((prev) =>
                  prev.map((row, ri) =>
                    ri === i ? row.map((c, ci) => (ci === side ? e.target.value : c)) : row,
                  ),
                )
              }
            />
          ))}
        </div>
      ))}
      {third ? null : (
        <button
          type="button"
          className="self-start text-caption underline"
          onClick={() => setThird(true)}
        >
          {t("addGame")}
        </button>
      )}
      {error ? (
        <p role="alert" className="text-caption text-danger">
          {t(`error.${error}`)}
        </p>
      ) : null}
      <div className="flex gap-2">
        <Button submit loading={busy} testID="score-submit">
          {submitLabel}
        </Button>
        <Button variant="ghost" onPress={onCancel}>
          ×
        </Button>
      </div>
    </form>
  );
}

function ScheduleForm({ match, onDone, t }: { match: TournamentMatch; onDone: () => void; t: T }) {
  const [court, setCourt] = useState(match.court_label ?? "");
  const [at, setAt] = useState("");
  const [error, setError] = useState<string | null>(null);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!at) return setError("validation");
    const r = await scheduleTournamentMatch(
      getBrowserClient(),
      match.id,
      court,
      new Date(vnLocalToIso(at)),
    );
    if (!r.ok) return setError(r.error);
    onDone();
  }
  return (
    <form onSubmit={submit} className="flex flex-wrap items-end gap-2" data-testid="schedule-form">
      <TextInput
        label={t("scheduleCourt")}
        value={court}
        onChangeText={setCourt}
        testID="schedule-court"
      />
      <label className="flex flex-col gap-1 text-body">
        {t("scheduleAt")}
        <input
          type="datetime-local"
          value={at}
          data-testid="schedule-at"
          onChange={(e) => setAt(e.target.value)}
          className="min-h-touch rounded-input border border-control bg-background px-3 text-body"
        />
      </label>
      <Button submit testID="schedule-submit">
        {t("schedule")}
      </Button>
      {error ? (
        <p role="alert" className="text-caption text-danger">
          {t(`error.${error}`)}
        </p>
      ) : null}
    </form>
  );
}

export function MatchCard({
  match,
  entries,
  userId,
  isOrganiser,
  tournamentStatus,
  locale,
  t,
  onChanged,
}: {
  match: TournamentMatch;
  entries: Map<string, TournamentEntry>;
  userId: string;
  isOrganiser: boolean;
  tournamentStatus: TournamentStatus;
  locale: string;
  t: T;
  onChanged: () => void;
}) {
  const client = getBrowserClient();
  const [mode, setMode] = useState<"score" | "resolve" | "schedule" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const action = matchAction(match, entries, userId, isOrganiser, tournamentStatus);
  const aLabel = slotLabel(match.entry_a, match.src_a, entries, t);
  const bLabel = slotLabel(match.entry_b, match.src_b, entries, t);
  const winnerA = match.winner_entry_id && match.winner_entry_id === match.entry_a;
  const winnerB = match.winner_entry_id && match.winner_entry_id === match.entry_b;
  const mine =
    (match.entry_a && entries.get(match.entry_a)?.player1_id === userId) ||
    (match.entry_a && entries.get(match.entry_a)?.player2_id === userId) ||
    (match.entry_b && entries.get(match.entry_b)?.player1_id === userId) ||
    (match.entry_b && entries.get(match.entry_b)?.player2_id === userId);

  async function submitScore(games: MatchGameScore[]) {
    const r =
      mode === "resolve"
        ? await resolveTournamentDispute(client, match.id, games)
        : await enterTournamentScore(client, match.id, games);
    if (!r.ok) return r.error === "validation" ? "score" : r.error;
    setMode(null);
    onChanged();
    return null;
  }
  async function respond(confirm: boolean) {
    const r = await respondTournamentScore(client, match.id, confirm);
    if (!r.ok) return setError(r.error);
    setError(null);
    onChanged();
  }

  return (
    <li
      className={`${cardClass} ${mine ? "border-primary" : ""}`}
      data-testid="tournament-match"
      data-status={match.status}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={winnerA ? "font-bold" : ""} data-testid="match-a">
          {aLabel}
        </span>
        <span className="text-caption text-muted">vs</span>
        <span className={winnerB ? "font-bold" : ""} data-testid="match-b">
          {bLabel}
        </span>
      </div>
      {match.games.length > 0 ? (
        <Text variant="caption">{match.games.map((g) => `${g.a}–${g.b}`).join(" · ")}</Text>
      ) : null}
      <Text variant="caption">
        {t(`matchStatuses.${match.status}`)}
        {match.scheduled_at ? ` · ${formatWhen(match.scheduled_at, locale)}` : ""}
        {match.court_label ? ` · ${match.court_label}` : ""}
      </Text>
      {match.status === "disputed" && action !== "resolve" ? (
        <Text variant="caption">{t("disputedNote")}</Text>
      ) : null}
      {action === "wait" ? <Text variant="caption">{t("waitingOpponent")}</Text> : null}
      {error ? (
        <p role="alert" className="text-caption text-danger">
          {t(`error.${error}`)}
        </p>
      ) : null}
      {mode === "score" || mode === "resolve" ? (
        <ScoreForm
          initial={match.games}
          submitLabel={mode === "resolve" ? t("resolveScore") : t("submitScore")}
          onSubmit={submitScore}
          onCancel={() => setMode(null)}
          t={t}
        />
      ) : mode === "schedule" ? (
        <ScheduleForm
          match={match}
          t={t}
          onDone={() => {
            setMode(null);
            onChanged();
          }}
        />
      ) : (
        <div className="flex flex-wrap gap-2">
          {action === "enter" ? (
            <Button onPress={() => setMode("score")} testID="enter-score">
              {match.status === "awaiting_confirmation" ? t("editScore") : t("enterScore")}
            </Button>
          ) : null}
          {action === "confirm" ? (
            <>
              <Button onPress={() => void respond(true)} testID="confirm-score">
                {t("confirmScore")}
              </Button>
              <Button
                variant="secondary"
                onPress={() => void respond(false)}
                testID="dispute-score"
              >
                {t("disputeScore")}
              </Button>
            </>
          ) : null}
          {action === "resolve" ? (
            <Button onPress={() => setMode("resolve")} testID="resolve-score">
              {t("resolveScore")}
            </Button>
          ) : null}
          {isOrganiser &&
          tournamentStatus === "in_progress" &&
          match.status !== "confirmed" &&
          match.status !== "waiting" ? (
            <Button variant="ghost" onPress={() => setMode("schedule")} testID="open-schedule">
              {t("schedule")}
            </Button>
          ) : null}
        </div>
      )}
    </li>
  );
}
