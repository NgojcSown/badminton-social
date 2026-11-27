import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./db/types";

type Client = SupabaseClient<Database>;
export type ProfileLocale = "vi" | "en";

/** Writes `profiles.locale` for the signed-in user. No-op when signed out. Returns false on failure. */
export async function updateProfileLocale(client: Client, locale: ProfileLocale): Promise<boolean> {
  const { data } = await client.auth.getSession();
  const userId = data.session?.user.id;
  if (!userId) return false;
  const { error } = await client.from("profiles").update({ locale }).eq("id", userId);
  return !error;
}

/** Reads `profiles.locale` of the signed-in user, or null when signed out / not found. */
export async function fetchProfileLocale(client: Client): Promise<ProfileLocale | null> {
  const { data } = await client.auth.getSession();
  const userId = data.session?.user.id;
  if (!userId) return null;
  const { data: row } = await client
    .from("profiles")
    .select("locale")
    .eq("id", userId)
    .maybeSingle();
  return row?.locale === "en" || row?.locale === "vi" ? row.locale : null;
}
export type { EmailOtpType, Session } from "@supabase/supabase-js";
