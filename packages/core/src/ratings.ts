import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./db/types";

type Client = SupabaseClient<Database>;
type Fn = Database["public"]["Functions"];

export const RATING_DISCIPLINES = ["singles", "doubles"] as const;
export type RatingDiscipline = (typeof RATING_DISCIPLINES)[number];
/** Leaderboard cities: province codes of Hà Nội and TP.HCM. */
export const RATING_CITIES = [
  { code: "01", key: "HN" },
  { code: "79", key: "HCM" },
] as const;
export type RatingCityCode = (typeof RATING_CITIES)[number]["code"];
/** A player is ranked (and shown on leaderboards) after this many confirmed matches in the discipline. */
export const RATING_MIN_MATCHES = 5;
/** Skill-level bands (profile skill_level 1-7) offered as a leaderboard filter. */
export const RATING_LEVEL_BANDS = [
  { key: "all", min: null, max: null },
  { key: "beginner", min: 1, max: 2 },
  { key: "intermediate", min: 3, max: 4 },
  { key: "advanced", min: 5, max: 7 },
] as const;
export type RatingLevelBand = (typeof RATING_LEVEL_BANDS)[number]["key"];
export const LEADERBOARD_PAGE_SIZE = 20;

export type LeaderboardRow = Fn["rating_leaderboard"]["Returns"][number];
export type PlayerRatingSummary = Fn["player_rating_summary"]["Returns"][number];
export type RatedMatchRow = Fn["player_rated_matches"]["Returns"][number];
export type RatingPoint = Fn["player_rating_history"]["Returns"][number];

export interface LeaderboardQuery {
  /** Province code, see RATING_CITIES. */
  province: string;
  discipline: RatingDiscipline;
  /** Band key, or explicit min/max skill levels (explicit values win). */
  band?: RatingLevelBand;
  levelMin?: number | null;
  levelMax?: number | null;
  limit?: number;
  offset?: number;
}

export function levelBandRange(band: RatingLevelBand): { min: number | null; max: number | null } {
  const b = RATING_LEVEL_BANDS.find((x) => x.key === band);
  return { min: b?.min ?? null, max: b?.max ?? null };
}

export const isProvisional = (matchesPlayed: number): boolean => matchesPlayed < RATING_MIN_MATCHES;

/** Ranked players of a city + discipline (>= 5 matches), best first. `total_count` is the full list size. */
export async function fetchLeaderboard(
  client: Client,
  q: LeaderboardQuery,
): Promise<LeaderboardRow[]> {
  const band = levelBandRange(q.band ?? "all");
  const { data, error } = await client.rpc("rating_leaderboard", {
    p_province: q.province,
    p_discipline: q.discipline,
    p_level_min: q.levelMin ?? band.min ?? undefined,
    p_level_max: q.levelMax ?? band.max ?? undefined,
    p_limit: q.limit ?? LEADERBOARD_PAGE_SIZE,
    p_offset: q.offset ?? 0,
  });
  if (error) throw error;
  return data ?? [];
}

/** Rating, provisional flag and rank in the player's city, one row per discipline they have matches in. */
export async function fetchPlayerRating(
  client: Client,
  userId: string,
): Promise<PlayerRatingSummary[]> {
  const { data, error } = await client.rpc("player_rating_summary", { p_user: userId });
  if (error) throw error;
  return data ?? [];
}

/** Rank in city for one discipline: null while provisional / unrated. */
export async function fetchCityRank(
  client: Client,
  userId: string,
  discipline: RatingDiscipline,
): Promise<{ rank: number; total: number } | null> {
  const row = (await fetchPlayerRating(client, userId)).find((r) => r.discipline === discipline);
  return row && row.city_rank != null ? { rank: row.city_rank, total: row.city_total } : null;
}

/** Last rated (confirmed) matches, newest first. */
export async function fetchRecentRatedMatches(
  client: Client,
  userId: string,
  limit = 10,
): Promise<RatedMatchRow[]> {
  const { data, error } = await client.rpc("player_rated_matches", {
    p_user: userId,
    p_limit: limit,
  });
  if (error) throw error;
  return data ?? [];
}

/** Rating after each of the last matches, oldest first (for the profile chart). */
export async function fetchRatingHistory(
  client: Client,
  userId: string,
  discipline: RatingDiscipline,
  limit = 30,
): Promise<RatingPoint[]> {
  const { data, error } = await client.rpc("player_rating_history", {
    p_user: userId,
    p_discipline: discipline,
    p_limit: limit,
  });
  if (error) throw error;
  return data ?? [];
}

/** "+12" / "-8" / "+0": explicit sign so a rating change reads at a glance. */
export function formatDelta(delta: number): string {
  return `${delta >= 0 ? "+" : ""}${delta}`;
}

export interface RatingTrend {
  /** Rating after the last point. */
  current: number;
  peak: number;
  /** Current minus the first point. */
  delta: number;
  count: number;
}

/** Numbers behind a chart's text summary; null with fewer than 2 points (oldest first). */
export function ratingTrend(points: Pick<RatingPoint, "rating">[]): RatingTrend | null {
  if (points.length < 2) return null;
  const vals = points.map((p) => p.rating);
  const current = vals[vals.length - 1]!;
  return { current, peak: Math.max(...vals), delta: current - vals[0]!, count: vals.length };
}
