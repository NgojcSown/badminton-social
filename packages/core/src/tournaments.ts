import { uniqueChannelName } from "./realtime";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./db/types";
import { isValidGame, type MatchGameScore } from "./clubs";
import { generateBracket, MIN_ENTRIES, type BracketType } from "./tournament-bracket";

type Client = SupabaseClient<Database>;

export const TOURNAMENT_FORMATS = ["singles", "doubles", "mixed"] as const;
export type TournamentFormat = (typeof TOURNAMENT_FORMATS)[number];
export const TOURNAMENT_BRACKETS: readonly BracketType[] = [
  "groups_knockout",
  "single_elimination",
];
export const TOURNAMENT_STATUSES = [
  "draft",
  "registration_open",
  "in_progress",
  "finished",
] as const;
export type TournamentStatus = (typeof TOURNAMENT_STATUSES)[number];
export type EntryStatus = "invited" | "pending" | "approved" | "rejected" | "withdrawn";
export type TournamentMatchStatus =
  "waiting" | "scheduled" | "awaiting_confirmation" | "disputed" | "confirmed";
export const TOURNAMENT_PAGE_SIZE = 20;
export const MAX_ENTRIES_LIMIT = 64;

export interface TournamentListItem {
  id: string;
  name: string;
  province_code: string;
  district_code: string;
  court_id: string | null;
  court_name: string | null;
  starts_on: string;
  ends_on: string;
  format: TournamentFormat;
  bracket_type: BracketType;
  level_min: number;
  level_max: number;
  max_entries: number;
  status: TournamentStatus;
  organiser_id: string;
  organiser_name: string | null;
  entry_count: number;
  my_entry_status: EntryStatus | null;
}

export interface Tournament {
  id: string;
  name: string;
  description: string | null;
  organiser_id: string;
  organiser_club_id: string | null;
  province_code: string;
  district_code: string;
  court_id: string | null;
  starts_on: string;
  ends_on: string;
  format: TournamentFormat;
  bracket_type: BracketType;
  level_min: number;
  level_max: number;
  max_entries: number;
  advance_per_group: number;
  status: TournamentStatus;
  champion_entry_id: string | null;
}

export interface TournamentEntry {
  id: string;
  tournament_id: string;
  status: EntryStatus;
  seed: number | null;
  group_no: number | null;
  player1_id: string;
  player2_id: string | null;
  player1_name: string | null;
  player2_name: string | null;
}

export interface TournamentMatch {
  id: string;
  tournament_id: string;
  stage: "group" | "knockout";
  group_no: number | null;
  round: number;
  match_no: number;
  entry_a: string | null;
  entry_b: string | null;
  src_a: { group: number; rank: number } | null;
  src_b: { group: number; rank: number } | null;
  court_label: string | null;
  scheduled_at: string | null;
  status: TournamentMatchStatus;
  entered_by: string | null;
  winner_entry_id: string | null;
  games: MatchGameScore[];
}

export interface GroupStanding {
  entry_id: string;
  group_no: number;
  rank: number;
  played: number;
  wins: number;
  game_diff: number;
  point_diff: number;
}

// ===== validation =====

export type GamesProblem = "count" | "score" | "decided" | "undecided";

/** Best of 3 with a decided result: 2 or 3 games, each a finished game, no game after one side has 2. */
export function validateTournamentGames(games: MatchGameScore[]): GamesProblem | null {
  if (games.length < 2 || games.length > 3) return "count";
  let a = 0;
  let b = 0;
  for (const g of games) {
    if (a === 2 || b === 2) return "decided";
    if (!isValidGame(g.a, g.b)) return "score";
    if (g.a > g.b) a += 1;
    else b += 1;
  }
  return a === 2 || b === 2 ? null : "undecided";
}

export type TournamentProblem = "name" | "district" | "dates" | "level" | "entries";

export interface TournamentInput {
  name: string;
  description?: string;
  clubId?: string | null;
  provinceCode: string;
  districtCode: string;
  courtId?: string | null;
  startsOn: string;
  endsOn: string;
  format: TournamentFormat;
  bracketType: BracketType;
  levelMin: number;
  levelMax: number;
  maxEntries: number;
}

export function validateTournament(input: TournamentInput): TournamentProblem | null {
  const name = input.name.trim();
  if (name.length < 2 || name.length > 100) return "name";
  if (!input.provinceCode || !input.districtCode) return "district";
  if (!input.startsOn || !input.endsOn || input.endsOn < input.startsOn) return "dates";
  if (input.levelMin < 1 || input.levelMax > 7 || input.levelMax < input.levelMin) return "level";
  if (
    !Number.isInteger(input.maxEntries) ||
    input.maxEntries < MIN_ENTRIES[input.bracketType] ||
    input.maxEntries < 4 ||
    input.maxEntries > MAX_ENTRIES_LIMIT
  ) {
    return "entries";
  }
  return null;
}

// ===== errors =====

export type TournamentError =
  "validation" | "state" | "not_allowed" | "not_found" | "full" | "duplicate" | "unknown";

export function tournamentErrorFrom(code: string | undefined): TournamentError {
  if (code === "22023") return "validation";
  if (code === "23514") return "state";
  if (code === "42501") return "not_allowed";
  if (code === "P0002") return "not_found";
  if (code === "P0429") return "full";
  if (code === "23505") return "duplicate";
  return "unknown";
}

type Result<T> = { ok: true; value: T } | { ok: false; error: TournamentError };

async function rpc<T>(
  p: PromiseLike<{ data: unknown; error: { code?: string } | null }>,
): Promise<Result<T>> {
  const { data, error } = await p;
  return error
    ? { ok: false, error: tournamentErrorFrom(error.code) }
    : { ok: true, value: data as T };
}

// ===== reads =====

export async function listTournaments(
  client: Client,
  opts: {
    province?: string;
    district?: string;
    format?: TournamentFormat;
    status?: TournamentStatus;
    mine?: boolean;
    offset?: number;
  } = {},
): Promise<{ tournaments: TournamentListItem[]; hasMore: boolean }> {
  const { data, error } = await client.rpc("list_tournaments", {
    p_province: opts.province || undefined,
    p_district: opts.district || undefined,
    p_format: opts.format || undefined,
    p_status: opts.status || undefined,
    p_mine: opts.mine ?? false,
    p_limit: TOURNAMENT_PAGE_SIZE + 1,
    p_offset: opts.offset ?? 0,
  });
  if (error || !data) return { tournaments: [], hasMore: false };
  const rows = data as unknown as TournamentListItem[];
  return {
    tournaments: rows.slice(0, TOURNAMENT_PAGE_SIZE),
    hasMore: rows.length > TOURNAMENT_PAGE_SIZE,
  };
}

export async function getTournament(client: Client, id: string): Promise<Tournament | null> {
  const { data } = await client.from("tournaments").select("*").eq("id", id).maybeSingle();
  return (data as unknown as Tournament | null) ?? null;
}

interface EntryRow {
  id: string;
  tournament_id: string;
  status: EntryStatus;
  seed: number | null;
  group_no: number | null;
  player1_id: string;
  player2_id: string | null;
  p1: { display_name: string | null } | null;
  p2: { display_name: string | null } | null;
}

const ENTRY_SELECT =
  "id, tournament_id, status, seed, group_no, player1_id, player2_id, p1:profiles!tournament_entries_player1_id_fkey(display_name), p2:profiles!tournament_entries_player2_id_fkey(display_name)";

function toEntry(r: EntryRow): TournamentEntry {
  return {
    id: r.id,
    tournament_id: r.tournament_id,
    status: r.status,
    seed: r.seed,
    group_no: r.group_no,
    player1_id: r.player1_id,
    player2_id: r.player2_id,
    player1_name: r.p1?.display_name ?? null,
    player2_name: r.p2?.display_name ?? null,
  };
}

/** Entries the caller may see: approved ones, their own, and everything for the organiser. */
export async function fetchEntries(
  client: Client,
  tournamentId: string,
): Promise<TournamentEntry[]> {
  const { data } = await client
    .from("tournament_entries")
    .select(ENTRY_SELECT)
    .eq("tournament_id", tournamentId)
    .order("seed", { nullsFirst: false })
    .order("created_at");
  return ((data ?? []) as unknown as EntryRow[]).map(toEntry);
}

export const entryLabel = (e: Pick<TournamentEntry, "player1_name" | "player2_name">): string =>
  [e.player1_name, e.player2_name].filter(Boolean).join(" / ") || "?";

interface MatchRow extends Omit<TournamentMatch, "games"> {
  games: { game_no: number; score_a: number; score_b: number }[];
}

const MATCH_SELECT =
  "id, tournament_id, stage, group_no, round, match_no, entry_a, entry_b, src_a, src_b, court_label, scheduled_at, status, entered_by, winner_entry_id, games:tournament_match_games(game_no, score_a, score_b)";

function toMatch(r: MatchRow): TournamentMatch {
  return {
    ...r,
    games: [...r.games]
      .sort((x, y) => x.game_no - y.game_no)
      .map((g) => ({ a: g.score_a, b: g.score_b })),
  };
}

export async function fetchMatches(
  client: Client,
  tournamentId: string,
): Promise<TournamentMatch[]> {
  const { data } = await client
    .from("tournament_matches")
    .select(MATCH_SELECT)
    .eq("tournament_id", tournamentId)
    .order("stage", { ascending: true })
    .order("group_no", { nullsFirst: true })
    .order("round")
    .order("match_no");
  return ((data ?? []) as unknown as MatchRow[]).map(toMatch);
}

export async function fetchStandings(
  client: Client,
  tournamentId: string,
): Promise<GroupStanding[]> {
  const { data } = await client.rpc("tournament_group_standings", { p_tournament: tournamentId });
  return (data ?? []) as unknown as GroupStanding[];
}

export interface MyTournamentMatch extends TournamentMatch {
  tournament_name: string;
  my_side: "a" | "b";
  opponent_label: string;
}

/** Matches of every tournament the user plays in, next to play first. */
export async function fetchMyMatches(client: Client, userId: string): Promise<MyTournamentMatch[]> {
  const { data: mine } = await client
    .from("tournament_entries")
    .select(ENTRY_SELECT)
    .or(`player1_id.eq.${userId},player2_id.eq.${userId}`)
    .eq("status", "approved");
  const myEntries = ((mine ?? []) as unknown as EntryRow[]).map(toEntry);
  if (myEntries.length === 0) return [];
  const ids = myEntries.map((e) => e.id);
  const { data } = await client
    .from("tournament_matches")
    .select(MATCH_SELECT + ", tournament:tournaments(name)")
    .or(`entry_a.in.(${ids.join(",")}),entry_b.in.(${ids.join(",")})`)
    .order("scheduled_at", { nullsFirst: false });
  const rows = (data ?? []) as unknown as (MatchRow & { tournament: { name: string } | null })[];
  const opponentIds = rows
    .map((r) => (ids.includes(r.entry_a ?? "") ? r.entry_b : r.entry_a))
    .filter((x): x is string => !!x);
  const opponents = new Map<string, TournamentEntry>();
  if (opponentIds.length > 0) {
    const { data: opp } = await client
      .from("tournament_entries")
      .select(ENTRY_SELECT)
      .in("id", opponentIds);
    for (const r of (opp ?? []) as unknown as EntryRow[]) opponents.set(r.id, toEntry(r));
  }
  return rows.map((r) => {
    const mySide = ids.includes(r.entry_a ?? "") ? "a" : "b";
    const oppId = mySide === "a" ? r.entry_b : r.entry_a;
    const opp = oppId ? opponents.get(oppId) : undefined;
    return {
      ...toMatch(r),
      tournament_name: r.tournament?.name ?? "",
      my_side: mySide,
      opponent_label: opp ? entryLabel(opp) : "",
    };
  });
}

/** Subscribes to match changes of one tournament; returns an unsubscribe function. */
export function subscribeToTournament(
  client: Client,
  tournamentId: string,
  onChange: () => void,
): () => void {
  const channel = client
    .channel(uniqueChannelName(`tournament:${tournamentId}`))
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "tournament_matches",
        filter: `tournament_id=eq.${tournamentId}`,
      },
      onChange,
    )
    .subscribe();
  return () => {
    void client.removeChannel(channel);
  };
}

// ===== role helpers =====

export function isEntryPlayer(e: TournamentEntry, userId: string): boolean {
  return e.player1_id === userId || e.player2_id === userId;
}

export function matchSideOf(
  m: TournamentMatch,
  entries: Map<string, TournamentEntry>,
  userId: string,
): "a" | "b" | null {
  const a = m.entry_a ? entries.get(m.entry_a) : undefined;
  const b = m.entry_b ? entries.get(m.entry_b) : undefined;
  if (a && isEntryPlayer(a, userId)) return "a";
  if (b && isEntryPlayer(b, userId)) return "b";
  return null;
}

export type MatchAction = "enter" | "confirm" | "wait" | "resolve" | null;

/** What the viewer can do with a match right now (RLS and the RPCs enforce it; this drives the UI). */
export function matchAction(
  m: TournamentMatch,
  entries: Map<string, TournamentEntry>,
  userId: string,
  isOrganiser: boolean,
  tournamentStatus: TournamentStatus,
): MatchAction {
  if (tournamentStatus !== "in_progress") return null;
  if (m.status === "disputed") return isOrganiser ? "resolve" : null;
  const side = matchSideOf(m, entries, userId);
  if (!side) return null;
  if (m.status === "scheduled") return "enter";
  if (m.status === "awaiting_confirmation") {
    const enteredBy = m.entered_by;
    const enteredSide = enteredBy ? matchSideOf(m, entries, enteredBy) : null;
    if (enteredBy === userId) return "enter"; // may correct until the opponent responds
    return enteredSide && enteredSide !== side ? "confirm" : "wait";
  }
  return null;
}

// ===== writes =====

export async function createTournament(
  client: Client,
  input: TournamentInput,
): Promise<Result<string>> {
  if (validateTournament(input)) return { ok: false, error: "validation" };
  return rpc<string>(
    client.rpc("create_tournament", {
      p_name: input.name.trim(),
      p_description: input.description?.trim() ?? "",
      p_club: (input.clubId ?? null) as unknown as string,
      p_province: input.provinceCode,
      p_district: input.districtCode,
      p_court: (input.courtId ?? null) as unknown as string,
      p_starts_on: input.startsOn,
      p_ends_on: input.endsOn,
      p_format: input.format,
      p_bracket: input.bracketType,
      p_level_min: input.levelMin,
      p_level_max: input.levelMax,
      p_max_entries: input.maxEntries,
    }),
  );
}

export const openTournamentRegistration = (client: Client, id: string) =>
  rpc<null>(client.rpc("open_tournament_registration", { p_tournament: id }));
export const registerForTournament = (client: Client, id: string, partnerId?: string) =>
  rpc<string>(
    client.rpc("register_tournament", { p_tournament: id, p_partner: partnerId ?? undefined }),
  );
export const respondTournamentPartner = (client: Client, entryId: string, accept: boolean) =>
  rpc<null>(client.rpc("respond_tournament_partner", { p_entry: entryId, p_accept: accept }));
export const withdrawTournamentEntry = (client: Client, entryId: string) =>
  rpc<null>(client.rpc("withdraw_tournament_entry", { p_entry: entryId }));
export const reviewTournamentEntry = (client: Client, entryId: string, approve: boolean) =>
  rpc<null>(client.rpc("review_tournament_entry", { p_entry: entryId, p_approve: approve }));
export const scheduleTournamentMatch = (
  client: Client,
  matchId: string,
  courtLabel: string,
  at: Date,
) =>
  rpc<null>(
    client.rpc("schedule_tournament_match", {
      p_match: matchId,
      p_court_label: courtLabel,
      p_at: at.toISOString(),
    }),
  );

const toGamesJson = (games: MatchGameScore[]) => games.map((g) => ({ a: g.a, b: g.b }));

export async function enterTournamentScore(
  client: Client,
  matchId: string,
  games: MatchGameScore[],
): Promise<Result<null>> {
  if (validateTournamentGames(games)) return { ok: false, error: "validation" };
  return rpc<null>(
    client.rpc("enter_tournament_score", { p_match: matchId, p_games: toGamesJson(games) }),
  );
}
export const respondTournamentScore = (client: Client, matchId: string, confirm: boolean) =>
  rpc<null>(client.rpc("respond_tournament_score", { p_match: matchId, p_confirm: confirm }));
export async function resolveTournamentDispute(
  client: Client,
  matchId: string,
  games: MatchGameScore[],
): Promise<Result<null>> {
  if (validateTournamentGames(games)) return { ok: false, error: "validation" };
  return rpc<null>(
    client.rpc("resolve_tournament_dispute", { p_match: matchId, p_games: toGamesJson(games) }),
  );
}

/** Seeds the approved entries (level, then registration order), builds the bracket and saves it. */
export async function startTournament(client: Client, t: Tournament): Promise<Result<null>> {
  const entries = (await fetchEntries(client, t.id)).filter((e) => e.status === "approved");
  if (entries.length < MIN_ENTRIES[t.bracket_type]) return { ok: false, error: "validation" };
  const playerIds = entries.flatMap((e) =>
    [e.player1_id, e.player2_id].filter((x): x is string => !!x),
  );
  const { data: profiles } = await client
    .from("player_profiles")
    .select("id, skill_level")
    .in("id", playerIds);
  const level = new Map((profiles ?? []).map((p) => [p.id, p.skill_level]));
  const { data: created } = await client
    .from("tournament_entries")
    .select("id, created_at")
    .eq("tournament_id", t.id);
  const createdAt = new Map((created ?? []).map((c) => [c.id, c.created_at]));
  const plan = generateBracket(
    entries.map((e) => {
      const lv = [e.player1_id, e.player2_id]
        .filter((x): x is string => !!x)
        .map((id) => level.get(id))
        .filter((x): x is number => typeof x === "number");
      return {
        id: e.id,
        level: lv.length ? lv.reduce((s, x) => s + x, 0) / lv.length : null,
        registeredAt: createdAt.get(e.id) ?? "",
      };
    }),
    t.bracket_type,
    t.advance_per_group,
  );
  return rpc<null>(
    client.rpc("generate_tournament_bracket", {
      p_tournament: t.id,
      p_plan:
        plan as unknown as Database["public"]["Functions"]["generate_tournament_bracket"]["Args"]["p_plan"],
    }),
  );
}

export interface PlayerHit {
  id: string;
  display_name: string | null;
  skill_level: number | null;
}

/** Partner lookup: players whose name contains `query` (privacy rules of the player_profiles view apply). */
export async function searchPlayers(
  client: Client,
  query: string,
  excludeId?: string,
): Promise<PlayerHit[]> {
  const q = query.trim().replace(/[%,()]/g, " ");
  if (q.length < 2) return [];
  const { data } = await client
    .from("player_profiles")
    .select("id, display_name, skill_level")
    .ilike("display_name", `%${q}%`)
    .neq("id", excludeId ?? "00000000-0000-0000-0000-000000000000")
    .limit(8);
  return (data ?? []) as PlayerHit[];
}

/** Name of a knockout round counted from the end: final, semi, quarter, else "Round n". */
export function roundKind(round: number, lastRound: number): "final" | "semi" | "quarter" | null {
  const fromEnd = lastRound - round;
  return fromEnd === 0 ? "final" : fromEnd === 1 ? "semi" : fromEnd === 2 ? "quarter" : null;
}
