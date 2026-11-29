import { newId } from "./ids";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./db/types";
import { reportContent, type ReportReason } from "./safety";

type Client = SupabaseClient<Database>;

export const MAX_POST_BODY = 2000;
export const MAX_POST_IMAGES = 4;
export const MAX_COMMENT_BODY = 1000;
export const POST_IMAGE_MAX_PX = 1600;
export const POST_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const POST_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const FEED_PAGE_SIZE = 20;
export const FEED_TABS = ["following", "near"] as const;
export type FeedTab = (typeof FEED_TABS)[number];
export const REPORT_REASONS: readonly ReportReason[] = [
  "spam",
  "harassment",
  "inappropriate",
  "other",
];

export type PostRow = Database["public"]["Tables"]["posts"]["Row"];
export type CommentRow = Database["public"]["Tables"]["post_comments"]["Row"];

/** One feed entry as returned by `feed_posts` (author name/avatar joined in). */
export interface FeedPost {
  id: string;
  author_id: string;
  author_name: string | null;
  author_avatar: string | null;
  body: string;
  images: string[];
  province_code: string | null;
  like_count: number;
  comment_count: number;
  liked_by_me: boolean;
  created_at: string;
  updated_at: string;
}

export interface FeedCursor {
  /** Kept as the raw string from the database: Date would truncate microseconds and break the cursor. */
  at: string;
  id: string;
}

export interface FeedPage {
  posts: FeedPost[];
  /** Pass to the next call; null when the feed is exhausted. */
  next: FeedCursor | null;
}

export interface PostInput {
  body: string;
  images: string[];
}

export type PostProblem = "empty" | "body" | "images";

export function validatePost(input: PostInput): PostProblem | null {
  if (input.body.length > MAX_POST_BODY) return "body";
  if (input.images.length > MAX_POST_IMAGES) return "images";
  if (!input.body.trim() && input.images.length === 0) return "empty";
  return null;
}

export function validateComment(body: string): "empty" | "body" | null {
  if (!body.trim()) return "empty";
  return body.length > MAX_COMMENT_BODY ? "body" : null;
}

export async function fetchFeed(
  client: Client,
  tab: FeedTab,
  cursor: FeedCursor | null = null,
  limit = FEED_PAGE_SIZE,
): Promise<FeedPage> {
  const { data, error } = await client.rpc("feed_posts", {
    p_tab: tab,
    p_before_at: cursor?.at,
    p_before_id: cursor?.id,
    p_limit: limit,
  });
  if (error || !data) return { posts: [], next: null };
  const posts = data as FeedPost[];
  const last = posts[posts.length - 1];
  return {
    posts,
    next: last && posts.length >= limit ? { at: last.created_at, id: last.id } : null,
  };
}

type PostWithAuthor = PostRow & {
  profiles: { display_name: string | null; avatar_path: string | null } | null;
};

/** A `posts` row with its author joined, in the `feed_posts` shape. Pure. */
export function toFeedPost({ profiles, ...p }: PostWithAuthor, likedByMe: boolean): FeedPost {
  return {
    id: p.id,
    author_id: p.author_id,
    author_name: profiles?.display_name ?? null,
    author_avatar: profiles?.avatar_path ?? null,
    body: p.body,
    images: p.images,
    province_code: p.province_code,
    like_count: p.like_count,
    comment_count: p.comment_count,
    liked_by_me: likedByMe,
    created_at: p.created_at,
    updated_at: p.updated_at,
  };
}

/**
 * One post by id (the target of a like / comment notification), or null when it does not exist,
 * was deleted or RLS hides it.
 */
export async function fetchPost(
  client: Client,
  id: string,
  userId: string,
): Promise<FeedPost | null> {
  const { data } = await client
    .from("posts")
    // `!posts_author_id_fkey`: `post_likes` is a second path from posts to profiles.
    .select("*, profiles!posts_author_id_fkey(display_name, avatar_path)")
    .eq("id", id)
    .maybeSingle();
  if (!data) return null;
  const { data: like } = await client
    .from("post_likes")
    .select("post_id")
    .eq("post_id", id)
    .eq("user_id", userId)
    .maybeSingle();
  return toFeedPost(data as PostWithAuthor, !!like);
}

/** Creates the caller's post; resolves to the new row's id, or null on failure. */
export async function createPost(
  client: Client,
  authorId: string,
  input: PostInput,
): Promise<string | null> {
  if (validatePost(input)) return null;
  const { data, error } = await client
    .from("posts")
    .insert({ author_id: authorId, body: input.body.trim(), images: input.images })
    .select("id")
    .single();
  return error ? null : data.id;
}

export async function updatePost(client: Client, id: string, input: PostInput): Promise<boolean> {
  if (validatePost(input)) return false;
  const { data, error } = await client
    .from("posts")
    .update({ body: input.body.trim(), images: input.images })
    .eq("id", id)
    .select("id");
  // RLS turns "not your post" into zero updated rows rather than an error.
  return !error && data.length === 1;
}

export async function deletePost(client: Client, id: string): Promise<boolean> {
  const { data, error } = await client.from("posts").delete().eq("id", id).select("id");
  return !error && data.length === 1;
}

/** Idempotent like/unlike. Resolves to the post's like count afterwards, or null on failure. */
export async function setPostLike(
  client: Client,
  postId: string,
  liked: boolean,
): Promise<number | null> {
  const { data, error } = await client.rpc("set_post_like", {
    p_post_id: postId,
    p_liked: liked,
  });
  return error ? null : data;
}

export interface CommentWithAuthor extends CommentRow {
  author_name: string | null;
}

export async function fetchComments(client: Client, postId: string): Promise<CommentWithAuthor[]> {
  const { data } = await client
    .from("post_comments")
    .select("*, profiles(display_name)")
    .eq("post_id", postId)
    .order("created_at", { ascending: true })
    .order("id", { ascending: true });
  return (data ?? []).map(({ profiles, ...c }) => ({
    ...c,
    author_name: (profiles as { display_name: string | null } | null)?.display_name ?? null,
  }));
}

/** Top-level comments with their replies (one level), oldest first. */
export function threadComments(
  comments: CommentWithAuthor[],
): { comment: CommentWithAuthor; replies: CommentWithAuthor[] }[] {
  const top = comments.filter((c) => !c.parent_id);
  return top.map((comment) => ({
    comment,
    replies: comments.filter((c) => c.parent_id === comment.id),
  }));
}

export async function addComment(
  client: Client,
  postId: string,
  authorId: string,
  body: string,
  parentId?: string,
): Promise<boolean> {
  if (validateComment(body)) return false;
  const { error } = await client.from("post_comments").insert({
    post_id: postId,
    author_id: authorId,
    body: body.trim(),
    parent_id: parentId ?? null,
  });
  return !error;
}

export async function deleteComment(client: Client, id: string): Promise<boolean> {
  const { data, error } = await client.from("post_comments").delete().eq("id", id).select("id");
  return !error && data.length === 1;
}

export function reportPost(
  client: Client,
  reporterId: string,
  post: Pick<FeedPost, "id" | "author_id">,
  reason: ReportReason,
) {
  return reportContent(client, {
    reporterId,
    targetType: "post",
    targetId: post.id,
    targetUserId: post.author_id,
    reason,
  });
}

export function reportComment(
  client: Client,
  reporterId: string,
  comment: Pick<CommentRow, "id" | "author_id">,
  reason: ReportReason,
) {
  return reportContent(client, {
    reporterId,
    targetType: "comment",
    targetId: comment.id,
    targetUserId: comment.author_id,
    reason,
  });
}

// ===== images =====

export function postImageUrl(client: Client, path: string): string {
  return client.storage.from("post-images").getPublicUrl(path).data.publicUrl;
}

export function validatePostImageFile(file: {
  size: number;
  type: string;
}): "type" | "size" | null {
  if (!(POST_IMAGE_TYPES as readonly string[]).includes(file.type)) return "type";
  return file.size > POST_IMAGE_MAX_BYTES ? "size" : null;
}

/** Uploads one (already resized) image into the caller's folder; resolves to its storage path. */
export async function uploadPostImage(
  client: Client,
  userId: string,
  file: Blob | ArrayBuffer,
  contentType = "image/jpeg",
): Promise<string | null> {
  const ext = contentType === "image/png" ? "png" : contentType === "image/webp" ? "webp" : "jpg";
  const path = `${userId}/${newId()}.${ext}`;
  const { error } = await client.storage.from("post-images").upload(path, file, { contentType });
  return error ? null : path;
}

/** Best-effort cleanup of the files of a deleted post. */
export async function removePostImages(client: Client, paths: string[]): Promise<void> {
  if (paths.length > 0) await client.storage.from("post-images").remove(paths);
}

/** "5 phút" style short relative time; falls back to a date after a week. */
export function timeAgo(iso: string, locale: "vi" | "en", now = Date.now()): string {
  const s = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 1000));
  const vi = locale === "vi";
  if (s < 60) return vi ? "vừa xong" : "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return vi ? `${m} phút trước` : `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return vi ? `${h} giờ trước` : `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return vi ? `${d} ngày trước` : `${d}d ago`;
  return new Date(iso).toLocaleDateString(vi ? "vi-VN" : "en-US", { timeZone: "Asia/Ho_Chi_Minh" });
}
