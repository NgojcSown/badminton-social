"use client";

import Link from "next/link";
import { useState } from "react";
import {
  MAX_POST_BODY,
  REPORT_REASONS,
  avatarUrl,
  deletePost,
  isFlagged,
  postImageUrl,
  removePostImages,
  reportPost,
  setPostLike,
  timeAgo,
  updatePost,
  type FeedPost,
} from "@bsn/core";
import { Avatar, Button } from "@bsn/ui/web";
import { useTranslation } from "@bsn/i18n";
import { getBrowserClient } from "../../lib/supabase/browser";
import { ConfirmDialog } from "../ui/ConfirmDialog";
import { Comments } from "./Comments";
import { ReportButton } from "./ReportButton";

export function PostCard({
  post: initial,
  userId,
  onDeleted,
  commentsOpen = false,
}: {
  post: FeedPost;
  userId: string;
  onDeleted: (id: string) => void;
  /** Start with the comments expanded (the post detail screen). */
  commentsOpen?: boolean;
}) {
  const { t, i18n } = useTranslation("feed");
  const { t: tm } = useTranslation("manage");
  const client = getBrowserClient();
  const locale = i18n.language === "en" ? "en" : "vi";
  const [post, setPost] = useState(initial);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(initial.body);
  const [showComments, setShowComments] = useState(commentsOpen);
  const [message, setMessage] = useState<string | null>(null);
  const [likeBusy, setLikeBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const mine = post.author_id === userId;
  const name = post.author_name ?? t("anonymous");
  const avatar = avatarUrl(client, post.author_avatar);

  async function toggleLike() {
    if (likeBusy) return;
    setLikeBusy(true);
    const liked = !post.liked_by_me;
    setPost((p) => ({ ...p, liked_by_me: liked, like_count: p.like_count + (liked ? 1 : -1) }));
    const count = await setPostLike(client, post.id, liked);
    if (count === null)
      setPost((p) => ({ ...p, liked_by_me: !liked, like_count: p.like_count + (liked ? -1 : 1) }));
    else setPost((p) => ({ ...p, like_count: count }));
    setLikeBusy(false);
  }

  async function saveEdit() {
    const ok = await updatePost(client, post.id, { body: draft, images: post.images });
    if (!ok) return setMessage(t("postFailed"));
    setPost((p) => ({ ...p, body: draft.trim(), updated_at: new Date().toISOString() }));
    setEditing(false);
    setMessage(null);
  }

  async function remove() {
    setConfirmDelete(false);
    if (!(await deletePost(client, post.id))) return setMessage(t("deleteFailed"));
    void removePostImages(client, post.images);
    onDeleted(post.id);
  }

  return (
    <article
      className="flex flex-col gap-2 rounded-card border border-border bg-card p-4 shadow-e1"
      data-testid="post-card"
    >
      <header className="flex items-center gap-2">
        {avatar ? (
          <img src={avatar} alt="" className="h-10 w-10 rounded-full object-cover" />
        ) : (
          <Avatar name={name} />
        )}
        <div className="flex flex-col">
          <Link
            href={`/players/${post.author_id}`}
            className="inline-flex min-h-touch items-center text-body font-semibold"
          >
            {name}
          </Link>
          <span className="text-caption text-muted">
            {timeAgo(post.created_at, locale)}
            {post.updated_at !== post.created_at && post.updated_at > post.created_at
              ? ` · ${t("edited")}`
              : ""}
          </span>
        </div>
      </header>

      {editing ? (
        <div className="flex flex-col gap-2">
          <textarea
            value={draft}
            rows={3}
            maxLength={MAX_POST_BODY}
            onChange={(e) => setDraft(e.target.value)}
            aria-label={t("composerLabel")}
            data-testid="edit-body"
            className="rounded-md border border-control bg-background p-2 text-body"
          />
          {isFlagged(draft) ? <p className="text-caption text-muted">{t("filterNotice")}</p> : null}
          <div className="flex gap-2">
            <Button onPress={() => void saveEdit()} testID="edit-save">
              {t("save")}
            </Button>
            <Button
              variant="ghost"
              onPress={() => {
                setEditing(false);
                setDraft(post.body);
              }}
            >
              {t("cancel")}
            </Button>
          </div>
        </div>
      ) : post.body ? (
        <p className="whitespace-pre-line text-body" data-testid="post-body">
          {post.body}
        </p>
      ) : null}

      {post.images.length > 0 ? (
        <div
          className={`grid gap-1 ${post.images.length === 1 ? "grid-cols-1" : "grid-cols-2"}`}
          data-testid="post-images"
        >
          {post.images.map((p) => (
            <img
              key={p}
              src={postImageUrl(client, p)}
              alt={t("imageAlt")}
              loading="lazy"
              className="max-h-96 w-full rounded-md object-cover"
            />
          ))}
        </div>
      ) : null}

      {message ? (
        <p role="alert" className="text-caption text-danger">
          {message}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-3 text-caption">
        <button
          type="button"
          aria-pressed={post.liked_by_me}
          onClick={() => void toggleLike()}
          data-testid="like-button"
          className={`min-h-touch min-w-touch px-2 font-semibold ${post.liked_by_me ? "text-primary" : "text-muted"}`}
        >
          {post.liked_by_me ? "♥" : "♡"} {post.liked_by_me ? t("unlike") : t("like")}
        </button>
        <span className="text-muted" data-testid="like-count">
          {t("likes", { count: post.like_count })}
        </span>
        <button
          type="button"
          onClick={() => setShowComments((s) => !s)}
          aria-expanded={showComments}
          data-testid="comments-toggle"
          className="min-h-touch min-w-touch px-2 font-semibold text-muted"
        >
          {t("comments", { count: post.comment_count })}
        </button>
        {mine && !editing ? (
          <>
            <button
              type="button"
              className="min-h-touch min-w-touch px-3 font-semibold text-primary"
              onClick={() => setEditing(true)}
              data-testid="edit-post"
            >
              {t("edit")}
            </button>
            <button
              type="button"
              className="min-h-touch min-w-touch px-3 font-semibold text-primary"
              onClick={() => setConfirmDelete(true)}
              data-testid="delete-post"
            >
              {t("delete")}
            </button>
          </>
        ) : null}
        {!mine ? (
          <ReportButton
            reasons={REPORT_REASONS}
            testId="report-post"
            onReport={(reason) => reportPost(client, userId, post, reason)}
          />
        ) : null}
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title={tm("postDelete.title")}
        description={tm("postDelete.description")}
        confirmLabel={tm("postDelete.confirm")}
        cancelLabel={tm("cancel")}
        onConfirm={() => void remove()}
        onCancel={() => setConfirmDelete(false)}
      />

      {showComments ? (
        <Comments
          post={post}
          userId={userId}
          onCountChange={(d) =>
            setPost((p) => ({ ...p, comment_count: Math.max(0, p.comment_count + d) }))
          }
        />
      ) : null}
    </article>
  );
}
