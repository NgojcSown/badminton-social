import * as ImagePicker from "expo-image-picker";
import { AVATAR_MAX_PX, uploadAvatar, validateAvatarFile } from "@bsn/core";
import { photoToJpeg } from "./photo-to-jpeg";
import { supabase } from "./supabase";

export type AvatarResult =
  { ok: true; path: string } | { ok: false; reason: "cancelled" | "type" | "size" | "upload" };

/** Picks an image, converts any decodable photo (HEIC included) to <= 512px JPEG on the device, checks the JPEG size (<= 5 MB), uploads it. */
export async function pickAndUploadAvatar(
  userId: string,
  previousPath: string | null,
): Promise<AvatarResult> {
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 1 });
  const asset = res.canceled ? null : res.assets[0];
  if (!asset) return { ok: false, reason: "cancelled" };
  const jpeg = await photoToJpeg(asset, AVATAR_MAX_PX);
  if (typeof jpeg === "string") return { ok: false, reason: jpeg };
  const problem = validateAvatarFile({ size: jpeg.size, type: "image/jpeg" });
  if (problem) return { ok: false, reason: problem };
  try {
    const body = jpeg.body;
    const path = await uploadAvatar(supabase, userId, body, "image/jpeg", previousPath);
    return path ? { ok: true, path } : { ok: false, reason: "upload" };
  } catch {
    return { ok: false, reason: "upload" };
  }
}
