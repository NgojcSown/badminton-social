import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./db/types";
import { PLAY_STYLES } from "./player-profile";

type Client = SupabaseClient<Database>;

export const PARTNER_PAGE_SIZE = 20;
export const INVITE_DAILY_LIMIT = 20;
export const MAX_AVAILABILITY_SLOTS = 21;
export const INVITE_MESSAGE_MAX = 280;
export const SEARCH_RADIUS_KM = [3, 5, 10, 20, 50] as const;
export const DEFAULT_RADIUS_KM = 10;
/** ISO weekday numbers, Monday first. */
export const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const;
export type Weekday = (typeof WEEKDAYS)[number];
export const INVITE_STATUSES = ["pending", "accepted", "declined", "cancelled"] as const;
export type InviteStatus = (typeof INVITE_STATUSES)[number];

export type AvailabilitySlot = Database["public"]["Tables"]["availability_slots"]["Row"];
export type PlayInvite = Database["public"]["Tables"]["play_invites"]["Row"];

/** One `search_partners` row. Deliberately has no coordinates: only district and rounded distance. */
export interface PartnerResult {
  id: string;
  display_name: string | null;
  avatar_path: string | null;
  skill_level: number | null;
  play_style: string | null;
  province_code: string | null;
  district_code: string | null;
  /** Whole kilometres, at least 1. */
  distance_km: number;
  /** Number of the partner's slots matching the requested availability (0 when no availability filter). */
  overlap_slots: number;
}

export interface PartnerFilters {
  maxKm: number;
  minLevel?: number;
  maxLevel?: number;
  playStyle?: (typeof PLAY_STYLES)[number];
  /** Explicit availability window. */
  weekday?: Weekday;
  from?: string;
  to?: string;
  /** Only partners whose slots overlap one of my own. */
  matchMySlots?: boolean;
}

export interface PartnerPage {
  partners: PartnerResult[];
  hasMore: boolean;
}

export type FilterProblem = "radius" | "level" | "time";

const TIME = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;

export function validateFilters(f: PartnerFilters): FilterProblem | null {
  if (!(f.maxKm >= 1 && f.maxKm <= 100)) return "radius";
  if (f.minLevel != null && f.maxLevel != null && f.minLevel > f.maxLevel) return "level";
  if (f.weekday != null && (f.from || f.to)) {
    if ((f.from && !TIME.test(f.from)) || (f.to && !TIME.test(f.to))) return "time";
    if (f.from && f.to && f.to <= f.from) return "time";
  }
  return null;
}

export async function searchPartners(
  client: Client,
  filters: PartnerFilters,
  offset = 0,
  limit = PARTNER_PAGE_SIZE,
): Promise<PartnerPage> {
  if (validateFilters(filters)) return { partners: [], hasMore: false };
  const { data, error } = await client.rpc("search_partners", {
    p_max_km: filters.maxKm,
    p_min_level: filters.minLevel,
    p_max_level: filters.maxLevel,
    p_play_style: filters.playStyle,
    p_weekday: filters.weekday,
    p_from: filters.weekday != null ? filters.from : undefined,
    p_to: filters.weekday != null ? filters.to : undefined,
    p_match_my_slots: filters.matchMySlots ?? false,
    p_limit: limit + 1,
    p_offset: offset,
  });
  if (error || !data) return { partners: [], hasMore: false };
  const rows = data as PartnerResult[];
  return { partners: rows.slice(0, limit), hasMore: rows.length > limit };
}

// ===== home location (snapped to ~1 km on the server; never read back) =====

export async function hasHomeLocation(client: Client): Promise<boolean> {
  const { data, error } = await client.rpc("has_home_location");
  return !error && data === true;
}

export async function setHomeLocation(client: Client, lat: number, lng: number): Promise<boolean> {
  const { error } = await client.rpc("set_home_location", { p_lat: lat, p_lng: lng });
  return !error;
}

/** Fallback without GPS: centre of the courts in the user's own district. */
export async function setHomeFromDistrict(client: Client): Promise<boolean> {
  const { data, error } = await client.rpc("set_home_from_district");
  return !error && data === true;
}

/** The caller's own opt-out flag; null when it cannot be read. profiles.discoverable has no SELECT grant. */
export async function getDiscoverable(client: Client): Promise<boolean | null> {
  const { data, error } = await client.rpc("get_my_discoverable");
  return error || typeof data !== "boolean" ? null : data;
}

export async function setDiscoverable(
  client: Client,
  userId: string,
  discoverable: boolean,
): Promise<boolean> {
  const { error } = await client.from("profiles").update({ discoverable }).eq("id", userId);
  return !error;
}

// ===== availability =====

export interface SlotInput {
  weekday: Weekday;
  start: string;
  end: string;
}

export function validateSlot(s: SlotInput): "time" | null {
  return TIME.test(s.start) && TIME.test(s.end) && s.end > s.start ? null : "time";
}

export const formatTime = (t: string) => t.slice(0, 5);

export async function fetchMySlots(client: Client): Promise<AvailabilitySlot[]> {
  const { data } = await client
    .from("availability_slots")
    .select("*")
    .order("weekday")
    .order("start_time");
  return data ?? [];
}

export async function addSlot(client: Client, userId: string, s: SlotInput): Promise<boolean> {
  if (validateSlot(s)) return false;
  const { error } = await client.from("availability_slots").insert({
    user_id: userId,
    weekday: s.weekday,
    start_time: s.start,
    end_time: s.end,
  });
  return !error;
}

export async function removeSlot(client: Client, id: string): Promise<boolean> {
  const { error } = await client.from("availability_slots").delete().eq("id", id);
  return !error;
}

// ===== invites =====

export type InviteError = "validation" | "rate_limit" | "duplicate" | "not_allowed" | "unknown";

export interface InviteInput {
  recipientId: string;
  courtId?: string | null;
  proposedAt?: string | null;
  message?: string | null;
}

/** Postgres error codes raised by the invite triggers/constraints. */
export function inviteErrorFrom(code: string | undefined): InviteError {
  if (code === "P0429") return "rate_limit";
  if (code === "23505") return "duplicate";
  if (code === "42501") return "not_allowed";
  if (code === "23514") return "validation";
  return "unknown";
}

export async function sendInvite(
  client: Client,
  senderId: string,
  input: InviteInput,
): Promise<{ ok: true } | { ok: false; error: InviteError }> {
  const message = input.message?.trim() || null;
  if (message && message.length > INVITE_MESSAGE_MAX) return { ok: false, error: "validation" };
  if (input.proposedAt && Number.isNaN(Date.parse(input.proposedAt))) {
    return { ok: false, error: "validation" };
  }
  const { error } = await client.from("play_invites").insert({
    sender_id: senderId,
    recipient_id: input.recipientId,
    court_id: input.courtId ?? null,
    proposed_at: input.proposedAt ?? null,
    message,
  });
  return error ? { ok: false, error: inviteErrorFrom(error.code) } : { ok: true };
}

export interface InviteWithPeople extends PlayInvite {
  sender_name: string | null;
  recipient_name: string | null;
  court_name: string | null;
}

export async function fetchMyInvites(client: Client): Promise<InviteWithPeople[]> {
  const { data } = await client
    .from("play_invites")
    .select(
      "*, sender:profiles!play_invites_sender_id_fkey(display_name), recipient:profiles!play_invites_recipient_id_fkey(display_name), court:courts(name)",
    )
    .order("created_at", { ascending: false })
    .limit(50);
  return (data ?? []).map(({ sender, recipient, court, ...i }) => ({
    ...i,
    sender_name: (sender as { display_name: string | null } | null)?.display_name ?? null,
    recipient_name: (recipient as { display_name: string | null } | null)?.display_name ?? null,
    court_name: (court as { name: string } | null)?.name ?? null,
  }));
}

/** Which transitions the UI offers; the database trigger is what actually enforces them. */
export function inviteActions(
  invite: Pick<PlayInvite, "status" | "sender_id" | "recipient_id">,
  me: string,
): InviteStatus[] {
  if (invite.status !== "pending") return [];
  if (invite.recipient_id === me) return ["accepted", "declined"];
  if (invite.sender_id === me) return ["cancelled"];
  return [];
}

export async function respondToInvite(
  client: Client,
  id: string,
  status: Exclude<InviteStatus, "pending">,
): Promise<boolean> {
  const { data, error } = await client
    .from("play_invites")
    .update({ status })
    .eq("id", id)
    .eq("status", "pending")
    .select("id");
  return !error && data.length === 1;
}
