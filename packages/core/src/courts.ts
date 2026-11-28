import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./db/types";

type Client = SupabaseClient<Database>;

export type CourtRow = Omit<Database["public"]["Tables"]["courts"]["Row"], "location">;
export type CourtStatus = "draft" | "published";
export const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export type Day = (typeof DAYS)[number];
export type OpeningHours = Partial<Record<Day, { open: string; close: string } | null>>;

/** Fields an admin edits; coordinates are plain lat/lng (the DB derives the PostGIS point). */
export interface CourtInput {
  name: string;
  address: string;
  province_code: string;
  district_code: string;
  lat: number;
  lng: number;
  opening_hours: OpeningHours;
  price_min_vnd: number | null;
  price_max_vnd: number | null;
  phone: string | null;
  zalo: string | null;
  court_count: number;
}

export type CourtField = keyof CourtInput;

const COLUMNS =
  "id,name,address,province_code,district_code,lat,lng,opening_hours,price_min_vnd,price_max_vnd,phone,zalo,court_count,photos,status,is_sample,created_by,created_at,updated_at,rating_avg,rating_count";
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Client-side validation mirroring the table constraints. Returns an error code per invalid field. */
export function validateCourtInput(input: CourtInput): Partial<Record<CourtField, string>> {
  const errors: Partial<Record<CourtField, string>> = {};
  if (!input.name.trim() || input.name.length > 120) errors.name = "name";
  if (!input.address.trim() || input.address.length > 250) errors.address = "address";
  if (!input.province_code || !input.district_code) errors.district_code = "district";
  if (!Number.isFinite(input.lat) || input.lat < -90 || input.lat > 90) errors.lat = "lat";
  if (!Number.isFinite(input.lng) || input.lng < -180 || input.lng > 180) errors.lng = "lng";
  if (!Number.isInteger(input.court_count) || input.court_count < 1 || input.court_count > 100) {
    errors.court_count = "courtCount";
  }
  const { price_min_vnd: min, price_max_vnd: max } = input;
  if (min !== null && (!Number.isInteger(min) || min < 0)) errors.price_min_vnd = "price";
  if (max !== null && (!Number.isInteger(max) || max < 0)) errors.price_max_vnd = "price";
  if (min !== null && max !== null && !errors.price_min_vnd && !errors.price_max_vnd && max < min) {
    errors.price_max_vnd = "priceRange";
  }
  for (const day of DAYS) {
    const h = input.opening_hours[day];
    if (h && (!HHMM.test(h.open) || !HHMM.test(h.close) || h.close <= h.open)) {
      errors.opening_hours = "hours";
    }
  }
  return errors;
}

export async function fetchIsAdmin(client: Client): Promise<boolean> {
  const { data: auth } = await client.auth.getUser();
  if (!auth.user) return false;
  const { data } = await client
    .from("profiles")
    .select("role")
    .eq("id", auth.user.id)
    .maybeSingle();
  return data?.role === "admin";
}

/** RLS decides what is returned: the public sees published courts, admins see drafts as well. */
export async function fetchCourts(client: Client, limit = 500): Promise<CourtRow[]> {
  const { data } = await client
    .from("courts")
    .select(COLUMNS)
    .order("province_code")
    .order("district_code")
    .order("name")
    .limit(limit);
  return (data ?? []) as CourtRow[];
}

export async function fetchCourt(client: Client, id: string): Promise<CourtRow | null> {
  const { data } = await client.from("courts").select(COLUMNS).eq("id", id).maybeSingle();
  return (data as CourtRow | null) ?? null;
}

export async function fetchRegions(client: Client) {
  const { data } = await client
    .from("regions")
    .select(
      "province_code,province_name_vi,province_name_en,district_code,district_name_vi,district_name_en",
    )
    .order("province_code")
    .order("district_name_vi");
  return data ?? [];
}

export type CourtSaveResult = { ok: true; id: string } | { ok: false };

/** Creates a draft (no id) or updates an existing court (id). Status changes go through setCourtStatus. */
export async function saveCourt(
  client: Client,
  input: CourtInput,
  id?: string,
): Promise<CourtSaveResult> {
  if (id) {
    const { error } = await client.from("courts").update(input).eq("id", id);
    return error ? { ok: false } : { ok: true, id };
  }
  const { data: auth } = await client.auth.getUser();
  const { data, error } = await client
    .from("courts")
    .insert({ ...input, created_by: auth.user?.id })
    .select("id")
    .single();
  return error || !data ? { ok: false } : { ok: true, id: data.id };
}

export async function setCourtStatus(
  client: Client,
  id: string,
  status: CourtStatus,
): Promise<boolean> {
  const { error } = await client.from("courts").update({ status }).eq("id", id);
  return !error;
}

/** Courts with the same name within 200 m (used to warn before saving). */
export async function findDuplicateCourts(
  client: Client,
  input: Pick<CourtInput, "name" | "lat" | "lng">,
  exceptId?: string,
): Promise<{ id: string; name: string; address: string }[]> {
  const { data } = await client.rpc("find_duplicate_courts", {
    p_name: input.name,
    p_lat: input.lat,
    p_lng: input.lng,
    except_id: exceptId,
  });
  return (data ?? []).map((c) => ({ id: c.id, name: c.name, address: c.address }));
}
