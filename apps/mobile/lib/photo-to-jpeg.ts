import * as ImageManipulator from "expo-image-manipulator";
import type { ImagePickerAsset } from "expo-image-picker";
import { fitWithin } from "@bsn/core";
import { decidePickedImage } from "./image-accept";

export type JpegPhoto = { uri: string; body: ArrayBuffer; size: number };

/**
 * Shared by post photos, chat images, review photos and avatars. HEIC/HEIF (iPhone default) and
 * every other decodable type is converted to JPEG here; callers validate the *resulting* JPEG
 * (type + size). Returns "type" for undecodable input and "upload" when conversion fails.
 */
export async function photoToJpeg(
  asset: ImagePickerAsset,
  maxPx: number,
): Promise<JpegPhoto | "type" | "upload"> {
  if (decidePickedImage(asset.mimeType) === "reject") return "type";
  try {
    const { w, h } = fitWithin(asset.width || maxPx, asset.height || maxPx, maxPx);
    const out = await ImageManipulator.manipulateAsync(
      asset.uri,
      [{ resize: { width: w, height: h } }],
      { compress: 0.85, format: ImageManipulator.SaveFormat.JPEG },
    );
    const body = await (await fetch(out.uri)).arrayBuffer();
    return { uri: out.uri, body, size: body.byteLength };
  } catch {
    return "upload";
  }
}
