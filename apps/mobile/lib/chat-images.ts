import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { CHAT_IMAGE_MAX_PX, fitWithin, uploadChatImage, validateChatImageFile } from "@bsn/core";
import { supabase } from "./supabase";

export type ChatImageResult =
  { ok: true; path: string } | { ok: false; reason: "cancelled" | "type" | "size" | "upload" };

/** Picks one photo, checks type/size (<= 5 MB), resizes to <= 1600px JPEG and uploads it to the conversation folder. */
export async function pickAndUploadChatImage(conversationId: string): Promise<ChatImageResult> {
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 1 });
  const asset = res.canceled ? undefined : res.assets[0];
  if (!asset) return { ok: false, reason: "cancelled" };
  const problem = validateChatImageFile({
    size: asset.fileSize ?? 0,
    type: asset.mimeType ?? "image/jpeg",
  });
  if (problem) return { ok: false, reason: problem };
  try {
    const { w, h } = fitWithin(
      asset.width || CHAT_IMAGE_MAX_PX,
      asset.height || CHAT_IMAGE_MAX_PX,
      CHAT_IMAGE_MAX_PX,
    );
    const out = await ImageManipulator.manipulateAsync(
      asset.uri,
      [{ resize: { width: w, height: h } }],
      { compress: 0.85, format: ImageManipulator.SaveFormat.JPEG },
    );
    const body = await (await fetch(out.uri)).arrayBuffer();
    const path = await uploadChatImage(supabase, conversationId, body, "image/jpeg");
    return path ? { ok: true, path } : { ok: false, reason: "upload" };
  } catch {
    return { ok: false, reason: "upload" };
  }
}
