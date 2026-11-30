import { useCallback, useEffect, useRef, useState } from "react";
import { FlatList, Pressable, Text, View } from "react-native";
import { FEED_TABS, fetchFeed, type FeedCursor, type FeedPost, type FeedTab } from "@bsn/core";
import { Button, CHIP_MAX_FONT_SCALE, EmptyState } from "@bsn/ui/native";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "@bsn/i18n";
import { feedFabVisible } from "../../lib/large-text";
import { useThemeColors } from "../../lib/theme";
import { Composer } from "../../components/feed/Composer";
import { PostCard } from "../../components/feed/PostCard";
import { useSession } from "../../lib/auth";
import { supabase } from "../../lib/supabase";
import { useTabBarInset } from "../../lib/tab-bar-inset";

export default function FeedScreen() {
  const tabInset = useTabBarInset();
  const theme = useThemeColors();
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
  const list = useRef<FlatList<FeedPost>>(null);
  // Content y of the composer's bottom edge (list pt-4 + its height); the FAB waits until it is gone.
  const composerBottom = useRef(0);
  const [fab, setFab] = useState(false);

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
    <View className="flex-1 bg-canvas">
      <FlatList
        ref={list}
        className="flex-1"
        contentContainerStyle={{ paddingBottom: tabInset }}
        contentContainerClassName="gap-3 px-4 pt-4"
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
        scrollEventThrottle={32}
        onScroll={(e) => {
          const show = feedFabVisible(e.nativeEvent.contentOffset.y, composerBottom.current);
          setFab((prev) => (prev === show ? prev : show));
        }}
        ListHeaderComponent={
          <View className="gap-3">
            <View
              onLayout={(e) => {
                composerBottom.current = 16 + e.nativeEvent.layout.y + e.nativeEvent.layout.height;
              }}
            >
              <Composer userId={userId} onPosted={() => void load(tab, null)} />
            </View>
            <View
              className="flex-row gap-1 rounded-full border border-border bg-secondary p-1"
              accessibilityRole="tablist"
            >
              {FEED_TABS.map((k) => (
                <Pressable
                  key={k}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: tab === k }}
                  testID={`tab-${k}`}
                  onPress={() => setTab(k)}
                  className={`min-h-touch flex-1 items-center justify-center rounded-full px-4 ${tab === k ? "bg-primary" : "bg-transparent"}`}
                >
                  <Text
                    numberOfLines={1}
                    maxFontSizeMultiplier={CHIP_MAX_FONT_SCALE}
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
      {fab ? (
        <Pressable
          testID="feed-fab"
          accessibilityRole="button"
          accessibilityLabel={t("composerLabel")}
          onPress={() => list.current?.scrollToOffset({ offset: 0, animated: true })}
          style={{ bottom: tabInset + 8 }}
          className="absolute right-4 h-14 w-14 items-center justify-center rounded-full bg-primary"
        >
          <Ionicons name="add" size={28} color={theme.primaryForeground} />
        </Pressable>
      ) : null}
    </View>
  );
}
