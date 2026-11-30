"use client";

import { useCallback, useEffect, useState } from "react";
import {
  canCancelNow,
  canResolveMatch,
  cancelSession,
  deleteMatch,
  fetchParticipants,
  fetchSessionMatches,
  getSession,
  joinSession,
  leaveSession,
  recordMatch,
  resolveMatch,
  sessionAction,
  validateMatch,
  type MatchGameScore,
  type SessionListItem,
  type SessionMatch,
  type SessionParticipant,
} from "@bsn/core";
import { Button, EmptyState, Heading, Screen, Text } from "@bsn/ui/web";
import { useTranslation } from "@bsn/i18n";
import { getBrowserClient } from "../../lib/supabase/browser";
import { ConfirmDialog, dangerOutlineClass } from "../ui/ConfirmDialog";
import { cardClass, formatVnd, formatWhen, type T } from "./shared";
import { SelectField, fieldClass } from "../ui/SelectField";

export function SessionDetail({ sessionId, userId }: { sessionId: string; userId: string }) {
  const { t, i18n } = useTranslation("clubs");
  const { t: tm } = useTranslation("manage");
  const tt = t as unknown as T;
  const client = getBrowserClient();
  const [s, setS] = useState<SessionListItem | null | undefined>(undefined);
  const [people, setPeople] = useState<SessionParticipant[]>([]);
  const [matches, setMatches] = useState<SessionMatch[]>([]);
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmingCancel, setConfirmingCancel] = useState(false);

  const load = useCallback(async () => {
    const row = await getSession(client, sessionId);
    setS(row);
    if (!row) return;
    setPeople(await fetchParticipants(client, sessionId));
    setMatches(await fetchSessionMatches(client, sessionId));
  }, [client, sessionId]);
  useEffect(() => {
    void load();
  }, [load]);

  if (s === undefined) return <Screen>…</Screen>;
  if (s === null) {
    return (
      <Screen>
        <EmptyState title={t("error.not_found")} />
      </Screen>
    );
  }

  const action = sessionAction(s);
  const started = Date.parse(s.starts_at) <= Date.now();
  const joined = people.filter((p) => p.status === "joined");
  const waiting = people.filter((p) => p.status === "waitlist");
  const nameOf = (id: string) =>
    people.find((p) => p.user_id === id)?.display_name ?? id.slice(0, 8);

  async function run(p: Promise<{ ok: boolean; error?: string }>) {
    const r = await p;
    setError(r.ok ? null : (r.error ?? "unknown"));
    if (r.ok) void load();
  }

  return (
    <Screen>
      <Heading level={1}>{s.title || s.court_name}</Heading>
      <Text variant="muted">
        {formatWhen(s.starts_at, i18n.language)} → {formatWhen(s.ends_at, i18n.language)} ·{" "}
        {s.court_name}
        {s.club_name ? ` · ${s.club_name}` : ""}
      </Text>
      {s.host_name ? <Text variant="caption">{t("host", { name: s.host_name })}</Text> : null}
      {s.notes ? <Text>{s.notes}</Text> : null}
      <Text>
        {t("joined", { joined: s.joined_count, max: s.max_slots })}
        {s.min_level != null || s.max_level != null
          ? ` · ${t("levelRange", { min: s.min_level ?? 1, max: s.max_level ?? 7 })}`
          : ""}
      </Text>
      <div data-testid="cost">
        <Text>
          {s.total_cost_vnd === 0
            ? t("free")
            : `${t("perPerson", { amount: formatVnd(s.cost_per_person_vnd) })} · ${t(
                "perPersonFull",
                {
                  amount: formatVnd(s.cost_if_full_vnd),
                  max: s.max_slots,
                },
              )}`}
        </Text>
      </div>
      {s.status === "cancelled" ? <Text>{t("cancelled")}</Text> : null}
      {error ? (
        <p role="alert" className="text-caption text-danger">
          {tt(`error.${error}`)}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {action === "join" || action === "join_waitlist" ? (
          <Button onPress={() => void run(joinSession(client, sessionId))} testID="join-session">
            {action === "join" ? t("joinSession") : t("joinWaitlist")}
          </Button>
        ) : null}
        {action === "leave" ? (
          <Button
            variant="secondary"
            disabled={!canCancelNow(s)}
            onPress={() => void run(leaveSession(client, sessionId))}
            testID="leave-session"
          >
            {t("leaveSession")}
          </Button>
        ) : null}
      </div>
      <Text variant="caption">
        {s.my_status === "joined"
          ? t("statusJoined")
          : s.my_status === "waitlist"
            ? t("statusWaitlist")
            : ""}
      </Text>
      {s.can_manage && s.status === "open" ? (
        <div className="flex flex-col gap-1 border-t border-border pt-3" data-testid="host-zone">
          <button
            type="button"
            className={`${dangerOutlineClass} self-start`}
            onClick={() => setConfirmingCancel(true)}
            data-testid="cancel-session"
          >
            {t("cancelSession")}
          </button>
        </div>
      ) : null}
      <ConfirmDialog
        open={confirmingCancel}
        title={tm("cancelSession.title", { name: s.title || s.court_name })}
        description={tm("cancelSession.description")}
        confirmLabel={tm("cancelSession.confirm")}
        cancelLabel={tm("cancelSession.keep")}
        onConfirm={() => {
          setConfirmingCancel(false);
          void run(cancelSession(client, sessionId));
        }}
        onCancel={() => setConfirmingCancel(false)}
      />

      <Heading level={2}>{t("participants")}</Heading>
      <ul className="flex flex-col gap-1" data-testid="participants">
        {joined.map((p) => (
          <li key={p.user_id} className="text-body">
            {p.display_name ?? p.user_id.slice(0, 8)}
          </li>
        ))}
      </ul>
      {waiting.length > 0 ? (
        <>
          <Heading level={3}>{t("waitlist")}</Heading>
          <ol className="flex list-decimal flex-col gap-1 pl-6" data-testid="waitlist">
            {waiting.map((p) => (
              <li key={p.user_id}>{p.display_name ?? p.user_id.slice(0, 8)}</li>
            ))}
          </ol>
        </>
      ) : null}

      <Heading level={2}>{t("results")}</Heading>
      {matches.length === 0 ? <Text variant="muted">{t("noResults")}</Text> : null}
      <ul className="flex flex-col gap-2" data-testid="matches">
        {matches.map((m) => (
          <li key={m.id} className={cardClass} data-status={m.status}>
            <Text>
              {m.players
                .filter((p) => p.side === "a")
                .map((p) => nameOf(p.user_id))
                .join(" + ")}{" "}
              vs{" "}
              {m.players
                .filter((p) => p.side === "b")
                .map((p) => nameOf(p.user_id))
                .join(" + ")}
            </Text>
            <Text>{m.games.map((g) => `${g.a}-${g.b}`).join(", ")}</Text>
            <Text variant="caption">{tt(`status.${m.status}`)}</Text>
            <div className="flex gap-2">
              {canResolveMatch(m, userId) ? (
                <>
                  <Button
                    onPress={() => void run(resolveMatch(client, m.id, true))}
                    testID="confirm-match"
                  >
                    {t("confirm")}
                  </Button>
                  <Button
                    variant="secondary"
                    onPress={() => void run(resolveMatch(client, m.id, false))}
                  >
                    {t("dispute")}
                  </Button>
                </>
              ) : null}
              {m.recorded_by === userId && m.status !== "confirmed" ? (
                <Button variant="secondary" onPress={() => void run(deleteMatch(client, m.id))}>
                  {t("deleteResult")}
                </Button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
      {started && s.my_status === "joined" && joined.length >= 2 ? (
        recording ? (
          <RecordMatchForm
            players={joined}
            userId={userId}
            onCancel={() => setRecording(false)}
            onSave={async (a, b, games) => {
              const r = await recordMatch(client, sessionId, a, b, games);
              setError(r.ok ? null : r.error);
              if (r.ok) {
                setRecording(false);
                void load();
              }
            }}
          />
        ) : (
          <div>
            <Button onPress={() => setRecording(true)} testID="record-match">
              {t("recordResult")}
            </Button>
          </div>
        )
      ) : null}
    </Screen>
  );
}

function RecordMatchForm({
  players,
  userId,
  onCancel,
  onSave,
}: {
  players: SessionParticipant[];
  userId: string;
  onCancel: () => void;
  onSave: (a: string[], b: string[], games: MatchGameScore[]) => Promise<void>;
}) {
  const { t } = useTranslation("clubs");
  const tt = t as unknown as T;
  const [a, setA] = useState<string[]>([userId, ""]);
  const [b, setB] = useState<string[]>(["", ""]);
  const [games, setGames] = useState<{ a: string; b: string }[]>([{ a: "21", b: "15" }]);
  const [problem, setProblem] = useState<string | null>(null);

  const pick = (
    side: string[],
    set: (v: string[]) => void,
    i: number,
    label: string,
    testID: string,
  ) => (
    <SelectField
      key={`${label}${i}`}
      aria-label={`${label} ${i + 1}`}
      data-testid={testID}
      value={side[i]}
      onChange={(e) => set(side.map((v, j) => (j === i ? e.target.value : v)))}
    >
      <option value="">{t("pickPlayer")}</option>
      {players.map((p) => (
        <option key={p.user_id} value={p.user_id}>
          {p.display_name ?? p.user_id.slice(0, 8)}
        </option>
      ))}
    </SelectField>
  );

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const sa = a.filter(Boolean);
    const sb = b.filter(Boolean);
    const g = games.map((x) => ({ a: Number(x.a), b: Number(x.b) }));
    const p = validateMatch(sa, sb, g);
    if (p) return setProblem(p);
    setProblem(null);
    await onSave(sa, sb, g);
  }

  return (
    <form onSubmit={submit} className={cardClass} data-testid="record-form">
      <Heading level={3}>{t("recordResult")}</Heading>
      <div className="grid gap-2 md:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Text>{t("sideA")}</Text>
          {[0, 1].map((i) => pick(a, setA, i, t("sideA"), `side-a-${i}`))}
        </div>
        <div className="flex flex-col gap-2">
          <Text>{t("sideB")}</Text>
          {[0, 1].map((i) => pick(b, setB, i, t("sideB"), `side-b-${i}`))}
        </div>
      </div>
      {games.map((g, i) => (
        <div key={i} className="flex items-center gap-2">
          <span className="w-16 text-body">{t("game", { n: i + 1 })}</span>
          {(["a", "b"] as const).map((k) => (
            <input
              key={k}
              type="number"
              min={0}
              max={30}
              aria-label={`${t("game", { n: i + 1 })} ${k.toUpperCase()}`}
              data-testid={`game-${i}-${k}`}
              className={`${fieldClass} w-20`}
              value={g[k]}
              onChange={(e) =>
                setGames(games.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)))
              }
            />
          ))}
        </div>
      ))}
      {games.length < 3 ? (
        <div>
          <Button variant="ghost" onPress={() => setGames([...games, { a: "21", b: "15" }])}>
            {t("addGame")}
          </Button>
        </div>
      ) : null}
      {problem ? (
        <p role="alert" className="text-caption text-danger">
          {tt(`error.${problem === "games" ? "score" : problem}`)}
        </p>
      ) : null}
      <div className="flex gap-2">
        <Button submit testID="match-submit">
          {t("save")}
        </Button>
        <Button variant="ghost" onPress={onCancel}>
          ×
        </Button>
      </div>
    </form>
  );
}
