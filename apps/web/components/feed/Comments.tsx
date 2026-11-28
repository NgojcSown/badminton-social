"use client";

import { useCallback, useEffect, useState } from "react";
import {
  MAX_COMMENT_BODY,
  REPORT_REASONS,
  addComment,
  deleteComment,
  fetchComments,
  reportComment,
  threadComments,
  timeAgo,
  type CommentWithAuthor,
  type FeedPost,
} from "@bsn/core";
import { Button } from "@bsn/ui/web";
import { useTranslation } from "@bsn/i18n";
import { getBrowserClient } from "../../lib/supabase/browser";
import { ReportButton } from "./ReportButton";

export function Comments({
  post,
  userId,
  onCountChange,
}: {
  post: FeedPost;
  userId: string;
  onCountChange: (delta: number) => void;
}) {
  const { t, i18n } = useTranslation("feed");
  const client = getBrowserClient();
  const locale = i18n.language === "en" ? "en" : "vi";
  const [comments, setComments] = useState<CommentWithAuthor[] | null>(null);
  const [body, setBody] = useState("");
  const [replyTo, setReplyTo] = useState<CommentWithAuthor | null>(null);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(
    async () => setComments(await fetchComments(client, post.id)),
    [client, post.id],
  );
  useEffect(() => {
    void load();
  }, [load]);

  async function send() {
    setBusy(true);
    const ok = await addComment(client, post.id, userId, body, replyTo?.id);
    setBusy(false);
    setError(!ok);
    if (!ok) return;
    setBody("");
    setReplyTo(null);
    onCountChange(1);
    await load();
  }

  async function remove(c: CommentWithAuthor) {
    if (!(await deleteComment(client, c.id))) return;
    // Deleting a top-level comment also deletes its replies.
    const gone = 1 + (comments ?? []).filter((x) => x.parent_id === c.id).length;
    onCountChange(-gone);
    await load();
  }

  const renderComment = (c: CommentWithAuthor, isReply: boolean) => (
    <li
      key={c.id}
      data-testid={isReply ? "reply-item" : "comment-item"}
      className={`flex flex-col gap-1 ${isReply ? "ml-6" : ""}`}
    >
      <p className="text-body">
        <span className="font-semibold">{c.author_name ?? t("anonymous")}</span>{" "}
        <span className="whitespace-pre-line">{c.body}</span>
      </p>
      <div className="flex flex-wrap items-center gap-3 text-caption text-muted">
        <span>{timeAgo(c.created_at, locale)}</span>
        {!isReply ? (
          <button
            type="button"
            className="min-h-touch font-semibold text-primary"
            onClick={() => setReplyTo(c)}
            data-testid="reply-button"
          >
            {t("reply")}
          </button>
        ) : null}
        {c.author_id === userId || post.author_id === userId ? (
          <button
            type="button"
            className="min-h-touch font-semibold text-primary"
            onClick={() => void remove(c)}
            data-testid="delete-comment"
          >
            {t("delete")}
          </button>
        ) : null}
        {c.author_id !== userId ? (
          <ReportButton
            reasons={REPORT_REASONS}
            testId="report-comment"
            onReport={(reason) => reportComment(client, userId, c, reason)}
          />
        ) : null}
      </div>
    </li>
  );

  const threads = threadComments(comments ?? []);
  return (
    <div className="flex flex-col gap-2 border-t border-border pt-2" data-testid="comments">
      {comments && threads.length === 0 ? (
        <p className="text-caption text-muted">{t("noComments")}</p>
      ) : null}
      <ul className="flex flex-col gap-2">
        {threads.map(({ comment, replies }) => (
          <li key={comment.id} className="flex flex-col gap-2">
            <ul className="flex flex-col gap-2">{renderComment(comment, false)}</ul>
            {replies.length > 0 ? (
              <ul className="flex flex-col gap-2">{replies.map((r) => renderComment(r, true))}</ul>
            ) : null}
          </li>
        ))}
      </ul>
      <form
        className="flex flex-col gap-1"
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
      >
        {replyTo ? (
          <p className="text-caption text-muted">
            {t("replyingTo", { name: replyTo.author_name ?? t("anonymous") })}{" "}
            <button type="button" className="text-primary" onClick={() => setReplyTo(null)}>
              {t("cancel")}
            </button>
          </p>
        ) : null}
        <div className="flex gap-2">
          <input
            value={body}
            maxLength={MAX_COMMENT_BODY}
            onChange={(e) => setBody(e.target.value)}
            placeholder={t("commentPlaceholder")}
            aria-label={t("commentPlaceholder")}
            data-testid="comment-input"
            className="min-h-touch flex-1 rounded-md border border-control bg-background px-2 text-body"
          />
          <Button
            submit
            loading={busy}
            disabled={!body.trim()}
            loadingLabel={t("commentSend")}
            testID="comment-send"
          >
            {t("commentSend")}
          </Button>
        </div>
        {error ? (
          <p role="alert" className="text-caption text-danger">
            {t("commentFailed")}
          </p>
        ) : null}
      </form>
    </div>
  );
}
