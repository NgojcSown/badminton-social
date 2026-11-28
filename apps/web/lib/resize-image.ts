import { AVATAR_MAX_PX, POST_IMAGE_MAX_PX, fitWithin } from "@bsn/core";

/** Decodes the picked image in the browser and re-encodes it as JPEG with its longer side <= 512px. */
export async function resizeAvatar(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const { w, h } = fitWithin(bitmap.width, bitmap.height, AVATAR_MAX_PX);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas unavailable");
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("encode failed"))), "image/jpeg", 0.85),
  );
}

const RESIZE_TIMEOUT_MS = 8000;

async function drawResized(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const { w, h } = fitWithin(bitmap.width, bitmap.height, POST_IMAGE_MAX_PX);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas unavailable");
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("encode failed"))), "image/jpeg", 0.85),
  );
}

/**
 * Post photos: longer side <= 1600px, JPEG. When the browser cannot decode/encode the image (or the
 * canvas step stalls), the original file is uploaded instead: it was already checked for type and
 * size (<= 5 MB), so the upload stays valid, just not downscaled.
 */
export async function resizePostImage(file: File): Promise<Blob> {
  try {
    return await Promise.race([
      drawResized(file),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("resize timed out")), RESIZE_TIMEOUT_MS),
      ),
    ]);
  } catch {
    return file;
  }
}
