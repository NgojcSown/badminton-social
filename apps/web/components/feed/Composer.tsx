"use client";

import { useRef, useState } from "react";
import {
  MAX_POST_BODY,
  MAX_POST_IMAGES,
  createPost,
  isFlagged,
  postImageUrl,
  uploadPostImage,
  validatePost,
  validatePostImageFile,
} from "@bsn/core";
import { Button } from "@bsn/ui/web";
import { useTranslation } from "@bsn/i18n";
import { getBrowserClient } from "../../lib/supabase/browser";
import { resizePostImage } from "../../lib/resize-image";

export function Composer({ userId, onPosted }: { userId: string; onPosted: () => void }) {
  const { t } = useTranslation("feed");
  const client = getBrowserClient();
  const [body, setBody] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  async function addImages(files: FileList | null) {
    if (!files) return;
    setError(null);
    setUploading(true);
    let count = images.length;
    const added: string[] = [];
    for (const file of Array.from(files)) {
      if (count >= MAX_POST_IMAGES) break;
      const problem = validatePostImageFile(file);
      if (problem) {
        setError(problem === "size" ? "imageErrorSize" : "imageErrorType");
        continue;
      }
      try {
        const path = await uploadPostImage(
          client,
          userId,
          await resizePostImage(file),
          "image/jpeg",
        );
        if (path) {
          added.push(path);
          count += 1;
        } else setError("imageErrorUpload");
      } catch {
        setError("imageErrorUpload");
      }
    }
    setImages((prev) => [...prev, ...added]);
    setUploading(false);
  }

  async function submit() {
    const problem = validatePost({ body, images });
    if (problem)
      return setError(
        problem === "empty"
          ? "postInvalidEmpty"
          : problem === "body"
            ? "postInvalidBody"
            : "imageLimit",
      );
    setBusy(true);
    const id = await createPost(client, userId, { body, images });
    setBusy(false);
    if (!id) return setError("postFailed");
    setBody("");
    setImages([]);
    setError(null);
    onPosted();
  }

  return (
    <form
      className="flex flex-col gap-2 rounded-md border border-border bg-surface p-3"
      data-testid="composer"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <label className="sr-only" htmlFor="composer-body">
        {t("composerLabel")}
      </label>
      <textarea
        id="composer-body"
        value={body}
        rows={3}
        maxLength={MAX_POST_BODY}
        placeholder={t("composerPlaceholder")}
        onChange={(e) => setBody(e.target.value)}
        data-testid="composer-body"
        className="rounded-md border border-border bg-background p-2 text-body"
      />
      {isFlagged(body) ? (
        <p className="text-caption text-muted" data-testid="composer-filter-notice">
          {t("filterNotice")}
        </p>
      ) : null}
      {images.length > 0 ? (
        <ul className="flex flex-wrap gap-2" data-testid="composer-images">
          {images.map((p) => (
            <li key={p} className="flex flex-col items-center gap-1">
              <img
                src={postImageUrl(client, p)}
                alt={t("imageAlt")}
                className="h-16 w-16 rounded-md object-cover"
              />
              <button
                type="button"
                className="text-caption text-primary"
                onClick={() => setImages((all) => all.filter((x) => x !== p))}
              >
                {t("removeImage")}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {error ? (
        <p role="alert" className="text-caption text-danger" data-testid="composer-error">
          {t(error as "postFailed", { count: MAX_POST_IMAGES })}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={fileInput}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          hidden
          data-testid="composer-file"
          onChange={(e) => {
            void addImages(e.target.files);
            e.target.value = "";
          }}
        />
        <Button
          variant="secondary"
          disabled={images.length >= MAX_POST_IMAGES}
          loading={uploading}
          loadingLabel={t("addImages")}
          onPress={() => fileInput.current?.click()}
          testID="composer-add-images"
        >
          {t("addImages")}
        </Button>
        <span className="text-caption text-muted">
          {t("charCount", { count: body.length, max: MAX_POST_BODY })}
        </span>
        <span className="ml-auto">
          <Button
            submit
            loading={busy}
            disabled={uploading}
            loadingLabel={t("posting")}
            testID="composer-submit"
          >
            {t("post")}
          </Button>
        </span>
      </div>
    </form>
  );
}
