/** Pure accept/convert decision for picked photos (no React Native imports, unit-testable under node). */

/** Formats iOS/Android pickers hand back that the image manipulator can decode and re-encode as JPEG. */
const CONVERTIBLE = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
  "image/heic-sequence",
  "image/heif-sequence",
];

export type PickDecision = "convert" | "reject";

/**
 * Decides at pick time. Any decodable still image (HEIC/HEIF included) is converted to JPEG by the
 * resize step; non-images and formats we cannot flatten (e.g. animated GIF) are rejected.
 * A missing mime type is treated as a photo (the picker omits it for some library assets).
 */
export function decidePickedImage(mimeType: string | null | undefined): PickDecision {
  if (!mimeType) return "convert";
  return CONVERTIBLE.includes(mimeType.toLowerCase()) ? "convert" : "reject";
}
