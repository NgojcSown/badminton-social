import * as ImagePicker from "expo-image-picker";
import { POST_IMAGE_MAX_PX, uploadPostImage, validatePostImageFile } from "@bsn/core";
import { photoToJpeg } from "./photo-to-jpeg";
import { supabase } from "./supabase";

export type PostImagesResult =
  { ok: true; paths: string[] } | { ok: false; reason: "cancelled" | "type" | "size" | "upload" };

/** Picks up to `remaining` photos, converts any decodable photo (HEIC included) to <= 1600px JPEG, checks the JPEG size (<= 5 MB), uploads them. */
export async function pickAndUploadPostImages(
  userId: string,
  remaining: number,
): Promise<PostImagesResult> {
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsMultipleSelection: true,
    selectionLimit: remaining,
    quality: 1,
  });
  if (res.canceled || res.assets.length === 0) return { ok: false, reason: "cancelled" };
  const paths: string[] = [];
  for (const asset of res.assets.slice(0, remaining)) {
    const jpeg = await photoToJpeg(asset, POST_IMAGE_MAX_PX);
    if (typeof jpeg === "string") return { ok: false, reason: jpeg };
    const problem = validatePostImageFile({ size: jpeg.size, type: "image/jpeg" });
    if (problem) return { ok: false, reason: problem };
    try {
      const body = jpeg.body;
      const path = await uploadPostImage(supabase, userId, body, "image/jpeg");
      if (!path) return { ok: false, reason: "upload" };
      paths.push(path);
    } catch {
      return { ok: false, reason: "upload" };
    }
  }
  return { ok: true, paths };
}
