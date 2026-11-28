import assert from "node:assert/strict";
import { test } from "node:test";
import { decidePickedImage } from "./image-accept.ts";

test("HEIC/HEIF and common photo types are converted to JPEG", () => {
  for (const t of ["image/heic", "image/HEIF", "image/jpeg", "image/png", "image/webp"]) {
    assert.equal(decidePickedImage(t), "convert", t);
  }
});

test("missing mime type is treated as a photo", () => {
  assert.equal(decidePickedImage(undefined), "convert");
  assert.equal(decidePickedImage(null), "convert");
});

test("gif and non-image types are rejected", () => {
  for (const t of ["image/gif", "application/pdf", "video/mp4", "text/plain"]) {
    assert.equal(decidePickedImage(t), "reject", t);
  }
});
