import { useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Image, Pressable, Text, TextInput, View } from "react-native";
import {
  MAX_POST_BODY,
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
import { Avatar, Button } from "@bsn/ui/native";
import { useTranslation } from "@bsn/i18n";
import { countKey } from "../../lib/plural-key";
import { supabase } from "../../lib/supabase";
import { Comments } from "./Comments";
import { ReportAction } from "./ReportAction";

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
  const router = useRouter();
  const locale = i18n.language === "en" ? "en" : "vi";
  const [post, setPost] = useState(initial);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(initial.body);
  const [showComments, setShowComments] = useState(commentsOpen);
  const [likeBusy, setLikeBusy] = useState(false);
  const mine = post.author_id === userId;
  const name = post.author_name ?? t("anonymous");
  const avatar = avatarUrl(supabase, post.author_avatar);

  async function toggleLike() {
    if (likeBusy) return;
    setLikeBusy(true);
    const liked = !post.liked_by_me;
    setPost((p) => ({ ...p, liked_by_me: liked, like_count: p.like_count + (liked ? 1 : -1) }));
    const count = await setPostLike(supabase, post.id, liked);
    if (count === null) {
      setPost((p) => ({ ...p, liked_by_me: !liked, like_count: p.like_count + (liked ? -1 : 1) }));
    } else setPost((p) => ({ ...p, like_count: count }));
    setLikeBusy(false);
  }

  async function saveEdit() {
    if (!(await updatePost(supabase, post.id, { body: draft, images: post.images }))) {
      return Alert.alert(t("postFailed"));
    }
    setPost((p) => ({ ...p, body: draft.trim(), updated_at: new Date().toISOString() }));
    setEditing(false);
  }

  function confirmDelete() {
    Alert.alert(t("deleteConfirm"), undefined, [
      { text: t("cancel"), style: "cancel" },
      {
        text: t("delete"),
        style: "destructive",
        onPress: () => {
          void deletePost(supabase, post.id).then((ok) => {
            if (!ok) return Alert.alert(t("deleteFailed"));
            void removePostImages(supabase, post.images);
            onDeleted(post.id);
          });
        },
      },
    ]);
  }

  return (
    <View className="gap-2 rounded-md border border-border bg-surface p-3" testID="post-card">
      <Pressable
        className="flex-row items-center gap-2"
        onPress={() => router.push({ pathname: "/player/[id]", params: { id: post.author_id } })}
      >
        {avatar ? (
          <Image
            source={{ uri: avatar }}
            className="h-10 w-10 rounded-full"
            accessibilityLabel={name}
          />
        ) : (
          <Avatar name={name} />
        )}
        <View>
          <Text className="text-body font-semibold text-foreground">{name}</Text>
          <Text className="text-caption text-muted">
            {timeAgo(post.created_at, locale)}
            {post.updated_at > post.created_at ? ` · ${t("edited")}` : ""}
          </Text>
        </View>
      </Pressable>

      {editing ? (
        <View className="gap-2">
          <TextInput
            value={draft}
            onChangeText={setDraft}
            multiline
            maxLength={MAX_POST_BODY}
            accessibilityLabel={t("composerLabel")}
            testID="edit-body"
            className="min-h-touch rounded-md border border-border bg-background p-2 text-body text-foreground"
          />
          {isFlagged(draft) ? (
            <Text className="text-caption text-muted">{t("filterNotice")}</Text>
          ) : null}
          <View className="flex-row gap-2">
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
          </View>
        </View>
      ) : post.body ? (
        <Text className="text-body text-foreground" testID="post-body">
          {post.body}
        </Text>
      ) : null}

      {post.images.length > 0 ? (
        <View className="flex-row flex-wrap gap-1" testID="post-images">
          {post.images.map((p) => (
            <Image
              key={p}
              source={{ uri: postImageUrl(supabase, p) }}
              accessibilityLabel={t("imageAlt")}
              className={`h-48 rounded-md ${post.images.length === 1 ? "w-full" : "w-[49%]"}`}
              resizeMode="cover"
            />
          ))}
        </View>
      ) : null}

      <View className="flex-row flex-wrap items-center gap-4">
        <Pressable
          className="min-h-touch justify-center"
          accessibilityRole="button"
          accessibilityState={{ selected: post.liked_by_me }}
          onPress={() => void toggleLike()}
          testID="like-button"
        >
          <Text
            className={`text-caption font-semibold ${post.liked_by_me ? "text-primary" : "text-muted"}`}
          >
            {post.liked_by_me ? "♥ " : "♡ "}
            {post.liked_by_me ? t("unlike") : t("like")}
          </Text>
        </Pressable>
        <Text className="text-caption text-muted" testID="like-count">
          {t(countKey(post.like_count, "likes", "likesOne"), { count: post.like_count })}
        </Text>
        <Pressable
          className="min-h-touch justify-center"
          onPress={() => setShowComments((s) => !s)}
          testID="comments-toggle"
        >
          <Text className="text-caption font-semibold text-muted">
            {t(countKey(post.comment_count, "comments", "commentsOne"), {
              count: post.comment_count,
            })}
          </Text>
        </Pressable>
        {mine && !editing ? (
          <>
            <Pressable
              className="min-h-touch justify-center"
              onPress={() => setEditing(true)}
              testID="edit-post"
            >
              <Text className="text-caption font-semibold text-primary">{t("edit")}</Text>
            </Pressable>
            <Pressable
              className="min-h-touch justify-center"
              onPress={confirmDelete}
              testID="delete-post"
            >
              <Text className="text-caption font-semibold text-primary">{t("delete")}</Text>
            </Pressable>
          </>
        ) : null}
        {!mine ? (
          <ReportAction
            testID="report-post"
            onReport={(reason) => reportPost(supabase, userId, post, reason)}
          />
        ) : null}
      </View>

      {showComments ? (
        <Comments
          post={post}
          userId={userId}
          onCountChange={(d) =>
            setPost((p) => ({ ...p, comment_count: Math.max(0, p.comment_count + d) }))
          }
        />
      ) : null}
    </View>
  );
}
