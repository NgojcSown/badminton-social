import { Ionicons } from "@expo/vector-icons";
import { MoreIcon } from "../MoreIcon";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Image, Pressable, Text, TextInput, useWindowDimensions, View } from "react-native";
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
import { isLargeText } from "../../lib/large-text";
import { postCountsLine } from "../../lib/post-counts";
import { supabase } from "../../lib/supabase";
import { useThemeColors } from "../../lib/theme";
import { Comments } from "./Comments";
import { promptReport, useReportLabels } from "./ReportAction";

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
  const large = isLargeText(useWindowDimensions().fontScale);
  const reportLabels = useReportLabels();
  const theme = useThemeColors();
  const router = useRouter();
  const locale = i18n.language === "en" ? "en" : "vi";
  const [post, setPost] = useState(initial);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(initial.body);
  const [showComments, setShowComments] = useState(commentsOpen);
  const [likeBusy, setLikeBusy] = useState(false);
  const [sent, setSent] = useState(false);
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

  function openMenu() {
    const report = {
      text: t("report"),
      onPress: () =>
        promptReport(
          reportLabels,
          (reason) => reportPost(supabase, userId, post, reason),
          () => setSent(true),
        ),
    };
    Alert.alert(
      t("postActions", { name }),
      undefined,
      mine
        ? [
            { text: t("edit"), onPress: () => setEditing(true) },
            { text: t("delete"), style: "destructive", onPress: confirmDelete },
            { text: t("cancel"), style: "cancel" },
          ]
        : [report, { text: t("cancel"), style: "cancel" }],
    );
  }

  const avatarEl = avatar ? (
    <Image
      source={{ uri: avatar }}
      className="h-10 w-10 shrink-0 rounded-full"
      accessibilityLabel={name}
    />
  ) : (
    <Avatar name={name} />
  );
  const nameEl = (
    <Text className={`text-body font-semibold text-foreground${large ? " min-w-0 flex-1" : ""}`}>
      {name}
    </Text>
  );
  const metaEl = (
    <Text className="text-caption text-muted">
      {timeAgo(post.created_at, locale)}
      {post.updated_at > post.created_at ? ` · ${t("edited")}` : ""}
    </Text>
  );

  return (
    <View className="gap-2 rounded-card border border-border bg-card p-4" testID="post-card">
      <Pressable
        className={large ? "gap-1" : "flex-row items-center gap-2"}
        onPress={() => router.push({ pathname: "/player/[id]", params: { id: post.author_id } })}
      >
        {/* R4-4: at accessibility sizes avatar and name share row one and the meta line takes the card's full width. */}
        <View className={large ? "flex-row items-center gap-2" : undefined}>
          {avatarEl}
          {large ? nameEl : null}
        </View>
        <View className="min-w-0 flex-1 shrink">
          {large ? null : nameEl}
          {metaEl}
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
            <View
              key={p}
              style={{ aspectRatio: 4 / 3 }}
              className={`overflow-hidden rounded-md bg-secondary ${post.images.length === 1 ? "w-full" : "w-[49%]"}`}
            >
              <Image
                source={{ uri: postImageUrl(supabase, p) }}
                accessibilityLabel={t("imageAlt")}
                className="h-full w-full"
                resizeMode="cover"
              />
            </View>
          ))}
        </View>
      ) : null}

      <Text className="text-caption text-muted" testID="post-counts">
        {postCountsLine(t, post.like_count, post.comment_count)}
      </Text>
      <View className="flex-row flex-wrap items-center gap-2">
        <Pressable
          className="min-h-touch flex-row items-center justify-center gap-2 rounded-full bg-secondary px-4"
          accessibilityRole="button"
          accessibilityState={{ selected: post.liked_by_me }}
          onPress={() => void toggleLike()}
          testID="like-button"
        >
          <Ionicons
            name={post.liked_by_me ? "heart" : "heart-outline"}
            size={20}
            color={post.liked_by_me ? theme.primary : theme.foreground}
          />
          <Text
            className={`text-body font-semibold ${post.liked_by_me ? "text-primary" : "text-secondary-foreground"}`}
          >
            {post.liked_by_me ? t("unlike") : t("like")}
          </Text>
        </Pressable>
        <Pressable
          className="min-h-touch flex-row items-center justify-center gap-2 rounded-full bg-secondary px-4"
          accessibilityRole="button"
          accessibilityState={{ expanded: showComments }}
          onPress={() => setShowComments((s) => !s)}
          testID="comments-toggle"
        >
          <Ionicons name="chatbubble-outline" size={20} color={theme.foreground} />
          <Text className="text-body font-semibold text-secondary-foreground">{t("comment")}</Text>
        </Pressable>
        <View className="flex-1" />
        {sent ? (
          <Text className="text-caption text-muted">{t("reportSent")}</Text>
        ) : editing ? null : (
          <Pressable
            testID="post-menu"
            accessibilityRole="button"
            accessibilityLabel={t("postActions", { name })}
            onPress={openMenu}
            className="min-h-touch min-w-touch items-center justify-center"
          >
            <MoreIcon />
          </Pressable>
        )}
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
