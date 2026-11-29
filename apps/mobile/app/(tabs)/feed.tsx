import { useCallback, useEffect, useRef, useState } from "react";
import { FlatList, Pressable, Text, View } from "react-native";
import { FEED_TABS, fetchFeed, type FeedCursor, type FeedPost, type FeedTab } from "@bsn/core";
import { Button, EmptyState } from "@bsn/ui/native";
import { useTranslation } from "@bsn/i18n";
import { Composer } from "../../components/feed/Composer";
import { PostCard } from "../../components/feed/PostCard";
import { useSession } from "../../lib/auth";
import { supabase } from "../../lib/supabase";
import { useTabBarInset } from "../../lib/tab-bar-inset";

export default function FeedScreen() {
  const tabInset = useTabBarInset();
  const { t } = useTranslation("feed");
  const session = useSession();
  const userId = session?.user.id ?? null;
  const [tab, setTab] = useState<FeedTab>("following");
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [next, setNext] = useState<FeedCursor | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  // Guards against a slow response of a previous tab/refresh overwriting the current one.
  const generation = useRef(0);

  const load = useCallback(async (target: FeedTab, cursor: FeedCursor | null) => {
    const gen = cursor ? generation.current : ++generation.current;
    setLoading(true);
    setFailed(false);
    const page = await fetchFeed(supabase, target, cursor).catch(() => null);
    if (gen !== generation.current) return;
    setLoading(false);
    if (!page) return setFailed(true);
    setPosts((prev) => {
      if (!cursor) return page.posts;
      const seen = new Set(prev.map((p) => p.id));
      return [...prev, ...page.posts.filter((p) => !seen.has(p.id))];
    });
    setNext(page.next);
  }, []);

  useEffect(() => {
    setPosts([]);
    setNext(null);
    void load(tab, null);
  }, [tab, load]);

  if (!userId) return null;
  return (
    <FlatList
      className="flex-1 bg-background"
      contentContainerStyle={{ paddingBottom: tabInset }}
      contentContainerClassName="gap-3 p-4"
      data={posts}
      keyExtractor={(p) => p.id}
      renderItem={({ item }) => (
        <PostCard
          post={item}
          userId={userId}
          onDeleted={(id) => setPosts((all) => all.filter((x) => x.id !== id))}
        />
      )}
      refreshing={loading && posts.length === 0}
      onRefresh={() => void load(tab, null)}
      onEndReached={() => {
        if (next && !loading) void load(tab, next);
      }}
      onEndReachedThreshold={0.5}
      ListHeaderComponent={
        <View className="gap-3">
          <Composer userId={userId} onPosted={() => void load(tab, null)} />
          <View className="flex-row gap-2" accessibilityRole="tablist">
            {FEED_TABS.map((k) => (
              <Pressable
                key={k}
                accessibilityRole="tab"
                accessibilityState={{ selected: tab === k }}
                testID={`tab-${k}`}
                onPress={() => setTab(k)}
                className={`min-h-touch justify-center rounded-md px-4 ${tab === k ? "bg-primary" : "bg-secondary"}`}
              >
                <Text
                  className={`text-body font-semibold ${tab === k ? "text-primary-foreground" : "text-secondary-foreground"}`}
                >
                  {t(k === "following" ? "tabFollowing" : "tabNear")}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      }
      ListEmptyComponent={
        failed ? (
          <View className="gap-2">
            <Text className="text-body text-danger">{t("loadFailed")}</Text>
            <Button variant="secondary" onPress={() => void load(tab, null)}>
              {t("retry")}
            </Button>
          </View>
        ) : loading ? (
          <View />
        ) : (
          <EmptyState
            title={t("empty")}
            description={t(tab === "following" ? "emptyFollowing" : "emptyNear")}
          />
        )
      }
    />
  );
}
