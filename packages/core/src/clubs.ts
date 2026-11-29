import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./db/types";

type Client = SupabaseClient<Database>;

export const CLUB_JOIN_POLICIES = ["public", "approval"] as const;
export type ClubJoinPolicy = (typeof CLUB_JOIN_POLICIES)[number];
export const CLUB_ROLES = ["owner", "admin", "member"] as const;
export type ClubRole = (typeof CLUB_ROLES)[number];
export const CLUB_NAME_MIN = 2;
export const CLUB_NAME_MAX = 80;
export const CLUB_PAGE_SIZE = 20;
export const SESSION_MIN_SLOTS = 2;
export const SESSION_MAX_SLOTS = 40;
export const DEFAULT_CANCEL_CUTOFF_MINUTES = 120;
/** Per-person shares are rounded up to this many VND. */
export const COST_ROUNDING_VND = 1000;
export const MAX_GAMES_PER_MATCH = 3;

export interface ClubListItem {
  id: string;
  name: string;
  description: string | null;
  province_code: string;
  district_code: string;
  join_policy: ClubJoinPolicy;
  member_count: number;
  my_role: ClubRole | null;
  my_status: "active" | "pending" | null;
}

export interface ClubMember {
  user_id: string;
  role: ClubRole;
  status: "active" | "pending";
  display_name: string | null;
}

export type ClubProblem = "name" | "district" | "description";

export interface ClubInput {
  name: string;
  description?: string;
  provinceCode: string;
  districtCode: string;
  joinPolicy: ClubJoinPolicy;
}

export function validateClub(input: ClubInput): ClubProblem | null {
  const name = input.name.trim();
  if (name.length < CLUB_NAME_MIN || name.length > CLUB_NAME_MAX) return "name";
  if (!input.provinceCode || !input.districtCode) return "district";
  if ((input.description ?? "").length > 1000) return "description";
  return null;
}

export async function listClubs(
  client: Client,
  opts: {
    query?: string;
    province?: string;
    district?: string;
    mine?: boolean;
    offset?: number;
  } = {},
): Promise<{ clubs: ClubListItem[]; hasMore: boolean }> {
  const { data, error } = await client.rpc("list_clubs", {
    p_query: opts.query?.trim() || undefined,
    p_province: opts.province || undefined,
    p_district: opts.district || undefined,
    p_mine: opts.mine ?? false,
    p_limit: CLUB_PAGE_SIZE + 1,
    p_offset: opts.offset ?? 0,
  });
  if (error || !data) return { clubs: [], hasMore: false };
  const rows = data as ClubListItem[];
  return { clubs: rows.slice(0, CLUB_PAGE_SIZE), hasMore: rows.length > CLUB_PAGE_SIZE };
}

export async function getClub(client: Client, id: string): Promise<ClubListItem | null> {
  const { data } = await client.from("clubs").select("*").eq("id", id).maybeSingle();
  if (!data) return null;
  const mine = await client.rpc("list_clubs", { p_limit: 50 });
  const found = (mine.data as ClubListItem[] | null)?.find((c) => c.id === id);
  if (found) return found;
  // Outside the first page of the directory: fall back to the row without membership numbers.
  return {
    ...(data as Omit<ClubListItem, "member_count" | "my_role" | "my_status">),
    member_count: 0,
    my_role: null,
    my_status: null,
  } as ClubListItem;
}

export type ClubError = "validation" | "limit" | "not_allowed" | "not_found" | "unknown";

export function clubErrorFrom(code: string | undefined): ClubError {
  if (code === "P0429") return "limit";
  if (code === "42501") return "not_allowed";
  if (code === "P0002") return "not_found";
  if (code === "23514" || code === "22023") return "validation";
  return "unknown";
}

export type SessionError =
  "validation" | "level" | "closed" | "not_allowed" | "not_found" | "limit" | "unknown";
export type ActionError = ClubError | SessionError;
type Result<T, E extends string = ClubError> = { ok: true; value: T } | { ok: false; error: E };

async function rpc<T, E extends string = ClubError>(
  p: PromiseLike<{ data: unknown; error: { code?: string } | null }>,
  map: (code: string | undefined) => E = clubErrorFrom as unknown as (
    code: string | undefined,
  ) => E,
): Promise<Result<T, E>> {
  const { data, error } = await p;
  return error ? { ok: false, error: map(error.code) } : { ok: true, value: data as T };
}

export async function createClub(client: Client, input: ClubInput): Promise<Result<string>> {
  if (validateClub(input)) return { ok: false, error: "validation" };
  return rpc<string>(
    client.rpc("create_club", {
      p_name: input.name.trim(),
      p_description: input.description?.trim() ?? "",
      p_province_code: input.provinceCode,
      p_district_code: input.districtCode,
      p_join_policy: input.joinPolicy,
    }),
  );
}

export const joinClub = (client: Client, id: string) =>
  rpc<"active" | "pending">(client.rpc("join_club", { p_club: id }));
export const leaveClub = (client: Client, id: string) =>
  rpc<null>(client.rpc("leave_club", { p_club: id }));
export const reviewClubMember = (client: Client, club: string, user: string, approve: boolean) =>
  rpc<null>(client.rpc("review_club_member", { p_club: club, p_user: user, p_approve: approve }));
export const setClubMemberRole = (client: Client, club: string, user: string, role: ClubRole) =>
  rpc<null>(client.rpc("set_club_member_role", { p_club: club, p_user: user, p_role: role }));
export const removeClubMember = (client: Client, club: string, user: string) =>
  rpc<null>(client.rpc("remove_club_member", { p_club: club, p_user: user }));

export async function fetchClubMembers(client: Client, clubId: string): Promise<ClubMember[]> {
  const { data } = await client
    .from("club_members")
    .select("user_id, role, status, profile:profiles(display_name)")
    .eq("club_id", clubId)
    .order("joined_at");
  return (data ?? []).map(({ profile, ...m }) => ({
    ...(m as Pick<ClubMember, "user_id" | "role" | "status">),
    display_name: (profile as { display_name: string | null } | null)?.display_name ?? null,
  }));
}

/** What the UI offers for a member row; the database functions are what actually enforce it. */
export function memberActions(
  me: { role: ClubRole | null },
  target: { role: ClubRole; status: "active" | "pending" },
): ("approve" | "reject" | "promote" | "demote" | "remove" | "make_owner")[] {
  if (me.role !== "owner" && me.role !== "admin") return [];
  if (target.status === "pending") return ["approve", "reject"];
  if (target.role === "owner") return [];
  if (me.role === "owner") {
    return target.role === "admin"
      ? ["demote", "make_owner", "remove"]
      : ["promote", "make_owner", "remove"];
  }
  return target.role === "member" ? ["remove"] : [];
}

// ===== play sessions =====

/** Equal share of the total, rounded UP to the next 1,000 VND (mirrors `session_cost_per_person`). */
export function costPerPerson(totalVnd: number, people: number): number {
  const n = Math.max(people, 1);
  return Math.ceil(totalVnd / n / COST_ROUNDING_VND) * COST_ROUNDING_VND;
}

export interface SessionListItem {
  id: string;
  club_id: string | null;
  club_name: string | null;
  host_id: string | null;
  host_name: string | null;
  court_id: string;
  court_name: string;
  title: string | null;
  notes: string | null;
  starts_at: string;
  ends_at: string;
  max_slots: number;
  min_level: number | null;
  max_level: number | null;
  total_cost_vnd: number;
  visibility: "public" | "club";
  status: "open" | "cancelled";
  cancel_cutoff_minutes: number;
  joined_count: number;
  waitlist_count: number;
  /** Share if only the currently joined players split the cost. */
  cost_per_person_vnd: number;
  /** Share once every slot is taken. */
  cost_if_full_vnd: number;
  my_status: "joined" | "waitlist" | "cancelled" | null;
  can_manage: boolean;
}

export interface SessionInput {
  courtId: string;
  startsAt: string;
  endsAt: string;
  maxSlots: number;
  clubId?: string | null;
  title?: string;
  notes?: string;
  minLevel?: number | null;
  maxLevel?: number | null;
  totalCostVnd: number;
  visibility: "public" | "club";
  cancelCutoffMinutes?: number;
}

export type SessionProblem = "court" | "time" | "slots" | "level" | "cost" | "visibility";

export function validateSession(input: SessionInput, now = Date.now()): SessionProblem | null {
  if (!input.courtId) return "court";
  const start = Date.parse(input.startsAt);
  const end = Date.parse(input.endsAt);
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start || start <= now) return "time";
  if (
    !Number.isInteger(input.maxSlots) ||
    input.maxSlots < SESSION_MIN_SLOTS ||
    input.maxSlots > SESSION_MAX_SLOTS
  )
    return "slots";
  if (input.minLevel != null && input.maxLevel != null && input.minLevel > input.maxLevel)
    return "level";
  if (
    !Number.isInteger(input.totalCostVnd) ||
    input.totalCostVnd < 0 ||
    input.totalCostVnd > 100_000_000
  )
    return "cost";
  if (input.visibility === "club" && !input.clubId) return "visibility";
  return null;
}

export async function listSessions(
  client: Client,
  opts: { clubId?: string; mine?: boolean; offset?: number; limit?: number } = {},
): Promise<{ sessions: SessionListItem[]; hasMore: boolean }> {
  const limit = opts.limit ?? 20;
  const { data, error } = await client.rpc("list_sessions", {
    p_club: opts.clubId,
    p_mine: opts.mine ?? false,
    p_limit: limit + 1,
    p_offset: opts.offset ?? 0,
  });
  if (error || !data) return { sessions: [], hasMore: false };
  const rows = data as SessionListItem[];
  return { sessions: rows.slice(0, limit), hasMore: rows.length > limit };
}

export async function getSession(client: Client, id: string): Promise<SessionListItem | null> {
  const { data } = await client.rpc("list_sessions", {
    p_session: id,
    p_from: "1970-01-01T00:00:00Z",
    p_limit: 1,
  });
  return ((data as SessionListItem[] | null) ?? [])[0] ?? null;
}

export async function createSession(
  client: Client,
  input: SessionInput,
): Promise<Result<string, SessionError>> {
  if (validateSession(input)) return { ok: false, error: "validation" };
  return rpc<string, SessionError>(
    client.rpc("create_session", {
      p_court: input.courtId,
      p_starts_at: input.startsAt,
      p_ends_at: input.endsAt,
      p_max_slots: input.maxSlots,
      p_club: input.clubId ?? undefined,
      p_title: input.title?.trim() || undefined,
      p_notes: input.notes?.trim() || undefined,
      p_min_level: input.minLevel ?? undefined,
      p_max_level: input.maxLevel ?? undefined,
      p_total_cost_vnd: input.totalCostVnd,
      p_visibility: input.visibility,
      p_cancel_cutoff_minutes: input.cancelCutoffMinutes ?? DEFAULT_CANCEL_CUTOFF_MINUTES,
    }),
    sessionErrorFrom,
  );
}

export const joinSession = (client: Client, id: string) =>
  rpc<"joined" | "waitlist", SessionError>(
    client.rpc("join_session", { p_session: id }),
    sessionErrorFrom,
  );
export const leaveSession = (client: Client, id: string) =>
  rpc<null, SessionError>(client.rpc("leave_session", { p_session: id }), sessionErrorFrom);
export const cancelSession = (client: Client, id: string) =>
  rpc<null, SessionError>(client.rpc("cancel_session", { p_session: id }), sessionErrorFrom);

export interface SessionParticipant {
  user_id: string;
  status: "joined" | "waitlist";
  display_name: string | null;
}

export async function fetchParticipants(
  client: Client,
  sessionId: string,
): Promise<SessionParticipant[]> {
  const { data } = await client
    .from("session_participants")
    .select("user_id, status, created_at, profile:profiles(display_name)")
    .eq("session_id", sessionId)
    .in("status", ["joined", "waitlist"])
    .order("created_at");
  return (data ?? []).map(({ profile, ...p }) => ({
    user_id: p.user_id,
    status: p.status as "joined" | "waitlist",
    display_name: (profile as { display_name: string | null } | null)?.display_name ?? null,
  }));
}

/** True while a joined player can still cancel (waitlisted players can always leave). */
export function canCancelNow(
  s: Pick<SessionListItem, "starts_at" | "cancel_cutoff_minutes" | "my_status">,
  now = Date.now(),
): boolean {
  if (s.my_status === "waitlist") return true;
  return (
    s.my_status === "joined" && now <= Date.parse(s.starts_at) - s.cancel_cutoff_minutes * 60_000
  );
}

/** Which main action a session card offers. */
export function sessionAction(
  s: Pick<SessionListItem, "status" | "starts_at" | "my_status" | "joined_count" | "max_slots">,
  now = Date.now(),
): "join" | "join_waitlist" | "leave" | "closed" {
  // A cancelled session keeps its participant rows, but there is no spot left to give up.
  if (s.status === "cancelled") return "closed";
  if (s.my_status === "joined" || s.my_status === "waitlist") return "leave";
  if (s.status !== "open" || Date.parse(s.starts_at) <= now) return "closed";
  return s.joined_count >= s.max_slots ? "join_waitlist" : "join";
}

/** Maps join/leave failures: 22023 = level outside the range, 23514 = closed / past the cancel cutoff / full. */
export function sessionErrorFrom(code: string | undefined): SessionError {
  if (code === "22023") return "level";
  if (code === "P0429") return "limit";
  if (code === "42501") return "not_allowed";
  if (code === "P0002") return "not_found";
  if (code === "23514") return "closed";
  return "unknown";
}

// ===== match results =====

export type MatchStatus = "pending" | "confirmed" | "disputed";

export interface MatchGameScore {
  a: number;
  b: number;
}

/** A finished game: first to 21 win by 2, capped at 30 (mirrors `valid_badminton_game`). */
export function isValidGame(a: number, b: number): boolean {
  if (!Number.isInteger(a) || !Number.isInteger(b) || a === b) return false;
  const hi = Math.max(a, b);
  const lo = Math.min(a, b);
  if (hi === 21) return lo <= 19;
  if (hi >= 22 && hi <= 29) return hi - lo === 2;
  return hi === 30 && (lo === 28 || lo === 29);
}

export type MatchProblem = "players" | "games" | "score";

export function validateMatch(
  sideA: string[],
  sideB: string[],
  games: MatchGameScore[],
): MatchProblem | null {
  if (sideA.length < 1 || sideA.length > 2 || sideA.length !== sideB.length) return "players";
  if (new Set([...sideA, ...sideB]).size !== sideA.length * 2) return "players";
  if (games.length < 1 || games.length > MAX_GAMES_PER_MATCH) return "games";
  if (games.some((g) => !isValidGame(g.a, g.b))) return "score";
  return null;
}

export interface SessionMatch {
  id: string;
  session_id: string;
  recorded_by: string;
  status: MatchStatus;
  created_at: string;
  players: { user_id: string; side: "a" | "b"; display_name: string | null }[];
  games: MatchGameScore[];
}

export async function recordMatch(
  client: Client,
  sessionId: string,
  sideA: string[],
  sideB: string[],
  games: MatchGameScore[],
): Promise<Result<string, SessionError>> {
  if (validateMatch(sideA, sideB, games)) return { ok: false, error: "validation" };
  return rpc<string, SessionError>(
    client.rpc("record_match", {
      p_session: sessionId,
      p_side_a: sideA,
      p_side_b: sideB,
      p_games: games.map((g) => ({ a: g.a, b: g.b })),
    }),
    sessionErrorFrom,
  );
}

export const resolveMatch = (client: Client, id: string, confirm: boolean) =>
  rpc<null, SessionError>(
    client.rpc("resolve_match", { p_match: id, p_confirm: confirm }),
    sessionErrorFrom,
  );
export const deleteMatch = (client: Client, id: string) =>
  rpc<null, SessionError>(client.rpc("delete_match", { p_match: id }), sessionErrorFrom);

export async function fetchSessionMatches(
  client: Client,
  sessionId: string,
): Promise<SessionMatch[]> {
  const { data } = await client
    .from("session_matches")
    .select(
      "id, session_id, recorded_by, status, created_at, players:match_players(user_id, side, profile:profiles(display_name)), games:match_games(game_no, score_a, score_b)",
    )
    .eq("session_id", sessionId)
    .order("created_at");
  return (data ?? []).map((m) => ({
    id: m.id,
    session_id: m.session_id ?? "",
    recorded_by: m.recorded_by,
    status: m.status as MatchStatus,
    created_at: m.created_at,
    players: (
      m.players as unknown as {
        user_id: string;
        side: "a" | "b";
        profile: { display_name: string | null } | null;
      }[]
    ).map((p) => ({
      user_id: p.user_id,
      side: p.side,
      display_name: p.profile?.display_name ?? null,
    })),
    games: (m.games as unknown as { game_no: number; score_a: number; score_b: number }[])
      .sort((x, y) => x.game_no - y.game_no)
      .map((g) => ({ a: g.score_a, b: g.score_b })),
  }));
}

/** Whether `me` may confirm/dispute: they are on the other side from whoever recorded the result. */
export function canResolveMatch(m: SessionMatch, me: string): boolean {
  if (m.status !== "pending") return false;
  const mine = m.players.find((p) => p.user_id === me)?.side;
  const rec = m.players.find((p) => p.user_id === m.recorded_by)?.side;
  return mine != null && rec != null && mine !== rec;
}
