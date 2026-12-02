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
import { CommentIcon, HeartIcon } from "../icons";
import { ConfirmDialog } from "../ui/ConfirmDialog";
import { Menu, type MenuItem } from "../ui/Menu";
import { Comments } from "./Comments";
import { ReportPicker } from "./ReportButton";

const actionPill =
  "inline-flex min-h-touch flex-1 items-center justify-center gap-2 rounded-full bg-secondary px-4 text-body font-semibold text-secondary-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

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
  const [reporting, setReporting] = useState(false);
  const mine = post.author_id === userId;
  const name = post.author_name ?? t("anonymous");
  const avatar = avatarUrl(client, post.author_avatar);

  const menuItems: MenuItem[] = mine
    ? editing
      ? []
      : [
          { key: "edit", label: t("edit"), onSelect: () => setEditing(true), testID: "edit-post" },
          {
            key: "delete",
            label: t("delete"),
            onSelect: () => setConfirmDelete(true),
            danger: true,
            testID: "delete-post",
          },
        ]
    : reporting
      ? []
      : [
          {
            key: "report",
            label: t("report"),
            onSelect: () => setReporting(true),
            testID: "report-post",
          },
        ];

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
        {menuItems.length > 0 ? (
          <div className="ml-auto">
            <Menu
              label={t("postActions", { name })}
              items={menuItems}
              testID="post-menu"
              triggerClassName="inline-flex min-h-touch min-w-touch items-center justify-center rounded-full bg-secondary text-body font-bold text-secondary-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            />
          </div>
        ) : null}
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
          className={`grid gap-1 ${
            post.images.length === 1
              ? "grid-cols-1"
              : post.images.length === 3
                ? "h-80 grid-cols-2 grid-rows-2"
                : "grid-cols-2"
          }`}
          data-testid="post-images"
        >
          {post.images.map((p, i) => (
            <PostImage
              key={p}
              src={postImageUrl(client, p)}
              alt={t("imageAlt")}
              // UX-033: three photos are one large on the left and two small stacked on the right.
              fill={post.images.length === 3}
              className={post.images.length === 3 && i === 0 ? "row-span-2" : ""}
            />
          ))}
        </div>
      ) : null}

      {message ? (
        <p role="alert" className="text-caption text-danger">
          {message}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-x-2 border-b border-border pb-2 text-label text-muted">
        <span data-testid="like-count">{t("likes", { count: post.like_count })}</span>
        <span aria-hidden="true">·</span>
        <span data-testid="comment-count">{t("comments", { count: post.comment_count })}</span>
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          aria-pressed={post.liked_by_me}
          onClick={() => void toggleLike()}
          data-testid="like-button"
          className={actionPill}
        >
          {/* Teal on the grey pill is 4.4:1, so only the icon (3:1 needed) carries the colour. */}
          <span className={post.liked_by_me ? "text-primary" : undefined}>
            <HeartIcon filled={post.liked_by_me} />
          </span>
          {post.liked_by_me ? t("unlike") : t("like")}
        </button>
        <button
          type="button"
          onClick={() => setShowComments((s) => !s)}
          aria-expanded={showComments}
          data-testid="comments-toggle"
          className={actionPill}
        >
          <CommentIcon />
          {t("comment")}
        </button>
      </div>

      {reporting ? (
        <ReportPicker
          reasons={REPORT_REASONS}
          testId="report-post"
          autoFocus
          onReport={(reason) => reportPost(client, userId, post, reason)}
          onCancel={() => setReporting(false)}
        />
      ) : null}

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

/** A photo that falls back to a quiet tile when the file cannot be loaded (no broken-image alt text). */
function PostImage({
  src,
  alt,
  fill = false,
  className = "",
}: {
  src: string;
  alt: string;
  /** Fill the grid cell (fixed-height layouts) instead of the 3:2 / max-h-96 default. */
  fill?: boolean;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  if (failed)
    return (
      <div
        role="img"
        aria-label={alt}
        data-testid="post-image-fallback"
        className={`flex w-full items-center justify-center rounded-md bg-secondary text-muted ${fill ? "h-full" : "aspect-[3/2]"} ${className}`}
      >
        <svg
          width={32}
          height={32}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <circle cx="9" cy="10" r="1.5" />
          <path d="m21 16-5-5-9 9" />
        </svg>
      </div>
    );
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`w-full rounded-md object-cover ${fill ? "h-full min-h-0" : "max-h-96"} ${className}`}
    />
  );
}
