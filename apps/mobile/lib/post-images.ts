import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { POST_IMAGE_MAX_PX, fitWithin, uploadPostImage, validatePostImageFile } from "@bsn/core";
import { supabase } from "./supabase";

export type PostImagesResult =
  { ok: true; paths: string[] } | { ok: false; reason: "cancelled" | "type" | "size" | "upload" };

/** Picks up to `remaining` photos, checks type/size (<= 5 MB), resizes to <= 1600px JPEG, uploads them. */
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
    const problem = validatePostImageFile({
      size: asset.fileSize ?? 0,
      type: asset.mimeType ?? "image/jpeg",
    });
    if (problem) return { ok: false, reason: problem };
    try {
      const { w, h } = fitWithin(
        asset.width || POST_IMAGE_MAX_PX,
        asset.height || POST_IMAGE_MAX_PX,
        POST_IMAGE_MAX_PX,
      );
      const out = await ImageManipulator.manipulateAsync(
        asset.uri,
        [{ resize: { width: w, height: h } }],
        { compress: 0.85, format: ImageManipulator.SaveFormat.JPEG },
      );
      const body = await (await fetch(out.uri)).arrayBuffer();
      const path = await uploadPostImage(supabase, userId, body, "image/jpeg");
      if (!path) return { ok: false, reason: "upload" };
      paths.push(path);
    } catch {
      return { ok: false, reason: "upload" };
    }
  }
  return { ok: true, paths };
}
