import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "./db/types";

type Client = SupabaseClient<Database>;

/** Row of the `player_profiles` view: what the viewer is allowed to see (hidden fields are null). */
export type PlayerProfile = Database["public"]["Views"]["player_profiles"]["Row"];
export type RegionRow = Awaited<ReturnType<typeof import("./courts").fetchRegions>>[number];

export const SKILL_LEVELS = [1, 2, 3, 4, 5, 6, 7] as const;
export const PLAY_STYLES = ["singles", "doubles", "mixed"] as const;
export const HANDEDNESS = ["right", "left", "both"] as const;
export const VISIBILITIES = ["public", "members"] as const;
export const BIO_MAX = 280;
export const DISPLAY_NAME_MAX = 50;

export const profileInputSchema = z.object({
  display_name: z.string().trim().min(1).max(DISPLAY_NAME_MAX),
  skill_level: z.number().int().min(1).max(7),
  province_code: z.string().min(1),
  district_code: z.string().min(1),
  play_style: z.enum(PLAY_STYLES).nullable(),
  handedness: z.enum(HANDEDNESS).nullable(),
  bio: z.string().trim().max(BIO_MAX).nullable(),
  visibility: z.enum(VISIBILITIES),
  show_district: z.boolean(),
});
export type ProfileInput = z.infer<typeof profileInputSchema>;

/** Onboarding is complete once the level and the district (and a name) are set. */
export function isOnboarded(
  p: Pick<PlayerProfile, "skill_level" | "district_code" | "display_name"> | null | undefined,
): boolean {
  return !!p && p.skill_level != null && !!p.district_code && !!p.display_name?.trim();
}

export async function fetchMyProfile(client: Client): Promise<PlayerProfile | null> {
  const { data: auth } = await client.auth.getUser();
  if (!auth.user) return null;
  return fetchPlayerProfile(client, auth.user.id);
}

/** Returns null when the profile does not exist or the viewer may not see it (private / blocked / banned). */
export async function fetchPlayerProfile(
  client: Client,
  id: string,
): Promise<PlayerProfile | null> {
  const { data } = await client.from("player_profiles").select("*").eq("id", id).maybeSingle();
  return data;
}

/** Validates and saves the signed-in user's profile. Returns the field errors or a boolean outcome. */
export async function saveMyProfile(
  client: Client,
  userId: string,
  input: ProfileInput,
): Promise<{ ok: true } | { ok: false; fields: string[] }> {
  const parsed = profileInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, fields: [...new Set(parsed.error.issues.map((i) => String(i.path[0])))] };
  }
  const v = parsed.data;
  const { error } = await client
    .from("profiles")
    .update({ ...v, bio: v.bio || null })
    .eq("id", userId);
  return error ? { ok: false, fields: [] } : { ok: true };
}

// ===== follows =====

export async function followUser(client: Client, followerId: string, followeeId: string) {
  const { error } = await client
    .from("user_follows")
    .insert({ follower_id: followerId, followee_id: followeeId });
  return !error || error.code === "23505";
}

export async function unfollowUser(client: Client, followerId: string, followeeId: string) {
  const { error } = await client
    .from("user_follows")
    .delete()
    .eq("follower_id", followerId)
    .eq("followee_id", followeeId);
  return !error;
}

// ===== avatar =====

export const AVATAR_BUCKET = "avatars";
export const AVATAR_MAX_BYTES = 5 * 1024 * 1024;
export const AVATAR_MAX_PX = 512;
export const AVATAR_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export type AvatarProblem = "type" | "size";

/** Checks the picked file before any processing. The bucket enforces the same limits server-side. */
export function validateAvatarFile(file: { size: number; type: string }): AvatarProblem | null {
  if (!(AVATAR_MIME_TYPES as readonly string[]).includes(file.type)) return "type";
  if (file.size > AVATAR_MAX_BYTES) return "size";
  return null;
}

/** Scales (w, h) down so the longer side is at most `max`; never upscales. */
export function fitWithin(w: number, h: number, max = AVATAR_MAX_PX): { w: number; h: number } {
  const scale = Math.min(1, max / Math.max(w, h));
  return { w: Math.max(1, Math.round(w * scale)), h: Math.max(1, Math.round(h * scale)) };
}

/** Uploads an already resized avatar to `<userId>/<timestamp>.<ext>`, points the profile at it and removes the old file. */
export async function uploadAvatar(
  client: Client,
  userId: string,
  body: Blob | ArrayBuffer,
  contentType: (typeof AVATAR_MIME_TYPES)[number],
  previousPath?: string | null,
): Promise<string | null> {
  const ext = contentType === "image/png" ? "png" : contentType === "image/webp" ? "webp" : "jpg";
  const path = `${userId}/${Date.now()}.${ext}`;
  const up = await client.storage.from(AVATAR_BUCKET).upload(path, body, { contentType });
  if (up.error) return null;
  const { error } = await client.from("profiles").update({ avatar_path: path }).eq("id", userId);
  if (error) return null;
  if (previousPath && previousPath !== path) {
    await client.storage.from(AVATAR_BUCKET).remove([previousPath]);
  }
  return path;
}

export function avatarUrl(client: Client, path: string | null | undefined): string | null {
  return path ? client.storage.from(AVATAR_BUCKET).getPublicUrl(path).data.publicUrl : null;
}
