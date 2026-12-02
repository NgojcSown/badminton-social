"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  MAX_REVIEW_PHOTOS,
  deleteReview,
  reportContent,
  reviewPhotoUrl,
  saveReview,
  uploadReviewPhoto,
  validateReview,
  type ReviewWithAuthor,
} from "@bsn/core";
import { Button } from "@bsn/ui/web";
import { useTranslation } from "@bsn/i18n";
import { getBrowserClient } from "../../lib/supabase/browser";
import { Stars } from "./StarRating";

export function ReviewSection({
  courtId,
  userId,
  reviews,
}: {
  courtId: string;
  userId: string | null;
  reviews: ReviewWithAuthor[];
}) {
  const { t, i18n } = useTranslation("courts");
  const router = useRouter();
  const client = getBrowserClient();
  const mine = reviews.find((r) => r.user_id === userId);
  const [editing, setEditing] = useState(false);
  const [rating, setRating] = useState(mine?.rating ?? 0);
  const [body, setBody] = useState(mine?.body ?? "");
  const [photos, setPhotos] = useState<string[]>(mine?.photos ?? []);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const wasEditing = useRef(false);

  // Keyboard focus follows the form: into it when it opens, back to its opener when it closes.
  useEffect(() => {
    if (editing) formRef.current?.focus();
    else if (wasEditing.current) actionsRef.current?.querySelector("button")?.focus();
    wasEditing.current = editing;
  }, [editing]);

  function cancelEdit() {
    setRating(mine?.rating ?? 0);
    setBody(mine?.body ?? "");
    setPhotos(mine?.photos ?? []);
    setMessage(null);
    setEditing(false);
  }
  const [reported, setReported] = useState<Set<string>>(new Set());

  async function submit() {
    if (!userId) return;
    if (validateReview({ rating, body, photos })) return setMessage(t("reviewInvalid"));
    setBusy(true);
    const ok = await saveReview(client, courtId, userId, { rating, body, photos }, mine?.id);
    setBusy(false);
    setMessage(ok ? t("reviewSaved") : t("reviewFailed"));
    if (ok) {
      setEditing(false);
      router.refresh();
    }
  }

  async function addPhoto(file: File | undefined) {
    if (!file || !userId || photos.length >= MAX_REVIEW_PHOTOS) return;
    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const path = await uploadReviewPhoto(client, userId, file, ext, file.type || "image/jpeg");
    if (path) setPhotos((p) => [...p, path]);
    else setMessage(t("reviewFailed"));
  }

  async function remove() {
    if (!mine) return;
    if (await deleteReview(client, mine.id)) {
      setRating(0);
      setBody("");
      setPhotos([]);
      setEditing(false);
      router.refresh();
    }
  }

  async function report(r: ReviewWithAuthor) {
    if (!userId) return;
    const ok = await reportContent(client, {
      reporterId: userId,
      targetType: "review",
      targetId: r.id,
      targetUserId: r.user_id,
      reason: "inappropriate",
    });
    setMessage(ok ? t("reportSent") : t("reportFailed"));
    if (ok) setReported((s) => new Set(s).add(r.id));
  }

  const showForm = Boolean(userId) && editing;
  return (
    <section aria-labelledby="reviews-heading" className="flex flex-col gap-3">
      <h2 id="reviews-heading" className="text-heading font-semibold">
        {t("reviews")}
      </h2>
      {message ? (
        <p role="status" data-testid="review-message" className="text-body text-muted">
          {message}
        </p>
      ) : null}

      {!userId ? (
        <p className="text-body text-muted">
          <Link href="/sign-in" className="font-semibold text-primary">
            {t("signInToReview")}
          </Link>
        </p>
      ) : null}

      {reviews.length === 0 ? (
        <p className="text-body text-muted">{t("noReviews")}</p>
      ) : (
        <ul className="flex flex-col gap-2" data-testid="review-list">
          {reviews.map((r) => (
            <li
              key={r.id}
              className="rounded-card border border-border bg-card p-4 shadow-e1"
              data-testid="review-item"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-body font-semibold">
                  {r.user_id === userId ? t("yourReview") : (r.author_name ?? t("anonymous"))}
                </p>
                <Stars value={r.rating} label={t("star", { count: r.rating })} />
              </div>
              {r.body ? <p className="whitespace-pre-line text-body">{r.body}</p> : null}
              {r.photos.length > 0 ? (
                <div className="mt-1 flex gap-2">
                  {r.photos.map((p) => (
                    <img
                      key={p}
                      src={reviewPhotoUrl(client, p)}
                      alt=""
                      className="h-20 w-20 rounded-input object-cover"
                    />
                  ))}
                </div>
              ) : null}
              <p className="text-caption text-muted">
                {new Date(r.created_at).toLocaleDateString(
                  i18n.language === "vi" ? "vi-VN" : "en-US",
                  { timeZone: "Asia/Ho_Chi_Minh" },
                )}
              </p>
              {userId && r.user_id !== userId ? (
                <button
                  type="button"
                  disabled={reported.has(r.id)}
                  onClick={() => void report(r)}
                  data-testid="report-review"
                  className="min-h-touch text-caption font-semibold text-primary disabled:opacity-50"
                >
                  {reported.has(r.id) ? t("reportSent") : t("reportReview")}
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      {userId && !mine && !editing ? (
        <div ref={actionsRef}>
          <Button variant="secondary" onPress={() => setEditing(true)} testID="write-review">
            {t("writeReview")}
          </Button>
        </div>
      ) : null}

      {userId && mine && !editing ? (
        <div ref={actionsRef} className="flex gap-2">
          <Button variant="secondary" onPress={() => setEditing(true)} testID="edit-review">
            {t("editReview")}
          </Button>
          <Button variant="ghost" onPress={() => void remove()} testID="delete-review">
            {t("deleteReview")}
          </Button>
        </div>
      ) : null}

      {showForm ? (
        <form
          ref={formRef}
          tabIndex={-1}
          aria-label={mine ? t("editReview") : t("writeReview")}
          className="flex flex-col gap-2 rounded-card border border-border bg-card p-4 shadow-e1"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
          data-testid="review-form"
        >
          <p className="text-body font-medium">{mine ? t("editReview") : t("writeReview")}</p>
          <div role="radiogroup" aria-label={t("ratingLabel")} className="flex gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={rating === n}
                aria-label={t("star", { count: n })}
                data-testid={`rating-${n}`}
                onClick={() => setRating(n)}
                className="min-h-touch min-w-touch rounded-md text-heading text-primary"
              >
                {n <= rating ? "★" : "☆"}
              </button>
            ))}
          </div>
          <label className="flex flex-col gap-1 text-body font-medium">
            {t("reviewBody")}
            <textarea
              value={body}
              maxLength={2000}
              rows={3}
              onChange={(e) => setBody(e.target.value)}
              data-testid="review-body"
              className="rounded-input border border-control bg-card p-2 text-body"
            />
          </label>
          <div className="flex flex-wrap items-center gap-2">
            {photos.map((p) => (
              <div key={p} className="flex flex-col items-center gap-1">
                <img
                  src={reviewPhotoUrl(client, p)}
                  alt=""
                  className="h-16 w-16 rounded-input object-cover"
                />
                <button
                  type="button"
                  className="text-caption text-primary"
                  onClick={() => setPhotos((all) => all.filter((x) => x !== p))}
                >
                  {t("removePhoto")}
                </button>
              </div>
            ))}
            {photos.length < MAX_REVIEW_PHOTOS ? (
              <>
                <input
                  ref={fileInput}
                  type="file"
                  accept="image/*"
                  hidden
                  data-testid="review-photo-input"
                  onChange={(e) => {
                    void addPhoto(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
                <Button variant="secondary" onPress={() => fileInput.current?.click()}>
                  {t("addPhoto")}
                </Button>
              </>
            ) : null}
          </div>
          <div className="flex gap-2">
            <Button submit loading={busy} loadingLabel={t("submitReview")} testID="review-submit">
              {t("submitReview")}
            </Button>
            <Button variant="ghost" onPress={cancelEdit} testID="review-cancel">
              {t("cancelReview")}
            </Button>
          </div>
        </form>
      ) : null}
    </section>
  );
}
