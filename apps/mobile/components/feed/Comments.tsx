import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, Pressable, Text, TextInput, View } from "react-native";
import {
  MAX_COMMENT_BODY,
  addComment,
  deleteComment,
  fetchComments,
  reportComment,
  threadComments,
  timeAgo,
  type CommentWithAuthor,
  type FeedPost,
} from "@bsn/core";
import { Button } from "@bsn/ui/native";
import { useTranslation } from "@bsn/i18n";
import { listState } from "../../lib/list-state";
import { supabase } from "../../lib/supabase";
import { ReportAction } from "./ReportAction";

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
  const locale = i18n.language === "en" ? "en" : "vi";
  const [comments, setComments] = useState<CommentWithAuthor[] | null>(null);
  const [body, setBody] = useState("");
  const [replyTo, setReplyTo] = useState<CommentWithAuthor | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(
    async () => setComments(await fetchComments(supabase, post.id)),
    [post.id],
  );
  useEffect(() => {
    void load();
  }, [load]);

  async function send() {
    setBusy(true);
    const ok = await addComment(supabase, post.id, userId, body, replyTo?.id);
    setBusy(false);
    if (!ok) return Alert.alert(t("commentFailed"));
    setBody("");
    setReplyTo(null);
    onCountChange(1);
    await load();
  }

  async function remove(c: CommentWithAuthor) {
    if (!(await deleteComment(supabase, c.id))) return;
    onCountChange(-(1 + (comments ?? []).filter((x) => x.parent_id === c.id).length));
    await load();
  }

  const row = (c: CommentWithAuthor, isReply: boolean) => (
    <View
      key={c.id}
      className={`gap-1 ${isReply ? "ml-6" : ""}`}
      testID={isReply ? "reply-item" : "comment-item"}
    >
      <Text className="text-body text-foreground">
        <Text className="font-semibold">{c.author_name ?? t("anonymous")} </Text>
        {c.body}
      </Text>
      <View className="flex-row flex-wrap items-center gap-4">
        <Text className="text-caption text-muted">{timeAgo(c.created_at, locale)}</Text>
        {!isReply ? (
          <Pressable
            className="min-h-touch justify-center"
            onPress={() => setReplyTo(c)}
            testID="reply-button"
          >
            <Text className="text-caption font-semibold text-primary">{t("reply")}</Text>
          </Pressable>
        ) : null}
        {c.author_id === userId || post.author_id === userId ? (
          <Pressable
            className="min-h-touch justify-center"
            onPress={() => void remove(c)}
            testID="delete-comment"
          >
            <Text className="text-caption font-semibold text-primary">{t("delete")}</Text>
          </Pressable>
        ) : null}
        {c.author_id !== userId ? (
          <ReportAction
            testID="report-comment"
            onReport={(reason) => reportComment(supabase, userId, c, reason)}
          />
        ) : null}
      </View>
    </View>
  );

  const threads = threadComments(comments ?? []);
  const state = listState(comments);
  return (
    <View className="gap-2 border-t border-border pt-2" testID="comments">
      {state === "loading" ? <ActivityIndicator accessibilityLabel={t("loading")} /> : null}
      {state === "empty" ? (
        <Text className="text-caption text-muted">{t("noComments")}</Text>
      ) : null}
      {threads.map(({ comment, replies }) => (
        <View key={comment.id} className="gap-2">
          {row(comment, false)}
          {replies.map((r) => row(r, true))}
        </View>
      ))}
      {replyTo ? (
        <Pressable onPress={() => setReplyTo(null)}>
          <Text className="text-caption text-muted">
            {t("replyingTo", { name: replyTo.author_name ?? t("anonymous") })} · {t("cancel")}
          </Text>
        </Pressable>
      ) : null}
      <TextInput
        value={body}
        onChangeText={setBody}
        maxLength={MAX_COMMENT_BODY}
        placeholder={t("commentPlaceholder")}
        accessibilityLabel={t("commentPlaceholder")}
        testID="comment-input"
        className="min-h-touch rounded-md border border-border bg-background px-2 text-body text-foreground"
      />
      <Button
        loading={busy}
        disabled={!body.trim()}
        loadingLabel={t("commentSend")}
        onPress={() => void send()}
        testID="comment-send"
      >
        {t("commentSend")}
      </Button>
    </View>
  );
}
