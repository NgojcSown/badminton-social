import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { AVATAR_MAX_PX, fitWithin, uploadAvatar, validateAvatarFile } from "@bsn/core";
import { supabase } from "./supabase";

export type AvatarResult =
  { ok: true; path: string } | { ok: false; reason: "cancelled" | "type" | "size" | "upload" };

/** Picks an image, checks type/size (<= 5 MB), resizes to <= 512px JPEG on the device, uploads it. */
export async function pickAndUploadAvatar(
  userId: string,
  previousPath: string | null,
): Promise<AvatarResult> {
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 1 });
  const asset = res.canceled ? null : res.assets[0];
  if (!asset) return { ok: false, reason: "cancelled" };
  const problem = validateAvatarFile({
    size: asset.fileSize ?? 0,
    type: asset.mimeType ?? "image/jpeg",
  });
  if (problem) return { ok: false, reason: problem };
  try {
    const { w, h } = fitWithin(asset.width || AVATAR_MAX_PX, asset.height || AVATAR_MAX_PX);
    const out = await ImageManipulator.manipulateAsync(
      asset.uri,
      [{ resize: { width: w, height: h } }],
      { compress: 0.85, format: ImageManipulator.SaveFormat.JPEG },
    );
    const body = await (await fetch(out.uri)).arrayBuffer();
    const path = await uploadAvatar(supabase, userId, body, "image/jpeg", previousPath);
    return path ? { ok: true, path } : { ok: false, reason: "upload" };
  } catch {
    return { ok: false, reason: "upload" };
  }
}
