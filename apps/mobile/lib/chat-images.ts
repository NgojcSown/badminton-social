import * as ImagePicker from "expo-image-picker";
import { CHAT_IMAGE_MAX_PX, uploadChatImage, validateChatImageFile } from "@bsn/core";
import { photoToJpeg } from "./photo-to-jpeg";
import { supabase } from "./supabase";

export type ChatImageResult =
  { ok: true; path: string } | { ok: false; reason: "cancelled" | "type" | "size" | "upload" };

/** Picks one photo, converts any decodable photo (HEIC included) to <= 1600px JPEG, checks the JPEG size (<= 5 MB) and uploads it to the conversation folder. */
export async function pickAndUploadChatImage(conversationId: string): Promise<ChatImageResult> {
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 1 });
  const asset = res.canceled ? undefined : res.assets[0];
  if (!asset) return { ok: false, reason: "cancelled" };
  const jpeg = await photoToJpeg(asset, CHAT_IMAGE_MAX_PX);
  if (typeof jpeg === "string") return { ok: false, reason: jpeg };
  const problem = validateChatImageFile({ size: jpeg.size, type: "image/jpeg" });
  if (problem) return { ok: false, reason: problem };
  try {
    const body = jpeg.body;
    const path = await uploadChatImage(supabase, conversationId, body, "image/jpeg");
    return path ? { ok: true, path } : { ok: false, reason: "upload" };
  } catch {
    return { ok: false, reason: "upload" };
  }
}
