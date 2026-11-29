import { useEffect, useState } from "react";
import { ScrollView, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { fetchPost, type FeedPost } from "@bsn/core";
import { EmptyState } from "@bsn/ui/native";
import { useTranslation } from "@bsn/i18n";
import { PostCard } from "../../components/feed/PostCard";
import { useSession } from "../../lib/auth";
import { supabase } from "../../lib/supabase";

/** One post with its comments open: where a like / comment notification leads. */
export default function PostScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation("feed");
  const router = useRouter();
  const userId = useSession()?.user.id ?? null;
  // undefined: loading; null: not found.
  const [post, setPost] = useState<FeedPost | null | undefined>(undefined);

  useEffect(() => {
    if (!userId) return;
    let live = true;
    void fetchPost(supabase, id, userId)
      .catch(() => null)
      .then((p) => live && setPost(p));
    return () => {
      live = false;
    };
  }, [id, userId]);

  if (!userId || post === undefined) return null;
  if (!post) {
    return (
      <View className="flex-1 gap-4 bg-background p-4" testID="post-not-found">
        <EmptyState title={t("postNotFound")} description={t("postNotFoundHint")} />
      </View>
    );
  }
  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="p-4">
      <PostCard post={post} userId={userId} commentsOpen onDeleted={() => router.back()} />
    </ScrollView>
  );
}
