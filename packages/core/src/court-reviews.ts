import { newId } from "./ids";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./db/types";
import type { CourtRow } from "./courts";

type Client = SupabaseClient<Database>;

export type CourtReviewRow = Database["public"]["Tables"]["court_reviews"]["Row"];
export type CourtSubmissionRow = Database["public"]["Tables"]["court_submissions"]["Row"];
export const MAX_REVIEW_PHOTOS = 3;
export const MAX_REVIEW_BODY = 2000;

export interface ReviewInput {
  rating: number;
  body: string;
  photos: string[];
}

export function validateReview(input: ReviewInput): "rating" | "body" | "photos" | null {
  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) return "rating";
  if (input.body.length > MAX_REVIEW_BODY) return "body";
  if (input.photos.length > MAX_REVIEW_PHOTOS) return "photos";
  return null;
}

export interface ReviewWithAuthor extends CourtReviewRow {
  author_name: string | null;
}

export async function fetchReviews(client: Client, courtId: string): Promise<ReviewWithAuthor[]> {
  const { data } = await client
    .from("court_reviews")
    .select("*, profiles(display_name)")
    .eq("court_id", courtId)
    .order("created_at", { ascending: false });
  return (data ?? []).map(({ profiles, ...r }) => ({
    ...r,
    author_name: (profiles as { display_name: string | null } | null)?.display_name ?? null,
  }));
}

/** Creates the caller's review, or edits it when they already have one (one per user per court). */
export async function saveReview(
  client: Client,
  courtId: string,
  userId: string,
  input: ReviewInput,
  existingId?: string,
): Promise<boolean> {
  if (validateReview(input)) return false;
  const body = input.body.trim() || null;
  const { error } = existingId
    ? await client
        .from("court_reviews")
        .update({ rating: input.rating, body, photos: input.photos })
        .eq("id", existingId)
    : await client.from("court_reviews").insert({
        court_id: courtId,
        user_id: userId,
        rating: input.rating,
        body,
        photos: input.photos,
      });
  return !error;
}

export async function deleteReview(client: Client, id: string): Promise<boolean> {
  const { error } = await client.from("court_reviews").delete().eq("id", id);
  return !error;
}

/** Public URL of an uploaded review photo path. */
export function reviewPhotoUrl(client: Client, path: string): string {
  return client.storage.from("review-photos").getPublicUrl(path).data.publicUrl;
}

export async function uploadReviewPhoto(
  client: Client,
  userId: string,
  file: Blob | ArrayBuffer,
  ext = "jpg",
  contentType = "image/jpeg",
): Promise<string | null> {
  const path = `${userId}/${newId()}.${ext}`;
  const { error } = await client.storage.from("review-photos").upload(path, file, { contentType });
  return error ? null : path;
}

/** "4.5" style rating text, or null when unrated. */
export function ratingLabel(court: Pick<CourtRow, "rating_avg" | "rating_count">): string | null {
  return court.rating_count > 0 && court.rating_avg !== null ? court.rating_avg.toFixed(1) : null;
}

// ===== submissions =====

export interface SubmissionInput {
  name: string;
  address: string;
  province_code: string;
  district_code: string;
  lat: number | null;
  lng: number | null;
  phone: string | null;
  zalo: string | null;
  notes: string | null;
}

export function validateSubmission(input: SubmissionInput): string[] {
  const errors: string[] = [];
  if (!input.name.trim() || input.name.length > 120) errors.push("name");
  if (!input.address.trim() || input.address.length > 250) errors.push("address");
  if (!input.province_code || !input.district_code) errors.push("district");
  if ((input.lat === null) !== (input.lng === null)) errors.push("coordinates");
  if (input.lat !== null && (input.lat < -90 || input.lat > 90)) errors.push("lat");
  if (input.lng !== null && (input.lng < -180 || input.lng > 180)) errors.push("lng");
  return errors;
}

export async function submitCourt(
  client: Client,
  submitterId: string,
  input: SubmissionInput,
): Promise<boolean> {
  if (validateSubmission(input).length > 0) return false;
  const { error } = await client
    .from("court_submissions")
    .insert({ ...input, submitter_id: submitterId });
  return !error;
}

export async function fetchPendingSubmissions(client: Client): Promise<CourtSubmissionRow[]> {
  const { data } = await client
    .from("court_submissions")
    .select("*")
    .eq("status", "pending")
    .order("created_at", { ascending: true });
  return data ?? [];
}

/** Admin only (enforced in the database). Approving creates a draft court; a rejection can carry a reason. */
export async function reviewSubmission(
  client: Client,
  id: string,
  approve: boolean,
  reason?: string,
): Promise<boolean> {
  const { error } = await client.rpc("review_court_submission", {
    p_id: id,
    p_approve: approve,
    p_reason: reason,
  });
  return !error;
}
