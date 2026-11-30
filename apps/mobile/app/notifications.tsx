import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  RefreshControl,
  SectionList,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useRouter, type Href } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Avatar, Button, EmptyState } from "@bsn/ui/native";
import {
  fetchNotificationPage,
  groupNotifications,
  markNotificationsRead,
  subscribeToNotifications,
  upsertNotification,
  type NotificationGroup,
  type NotificationItem,
} from "@bsn/core";
import { formatDate, formatRelative, normalizeLocale, useTranslation } from "@bsn/i18n";
import { useSession } from "../lib/auth";
import { isLargeText } from "../lib/large-text";
import { applyMarkAllRead } from "../lib/mark-all-read";
import { emitUnreadChanged } from "../lib/nav-badge";
import { mobileNotificationRoute } from "../lib/notification-route";
import { supabase } from "../lib/supabase";
import { useThemeColors } from "../lib/theme";

export default function NotificationsScreen() {
  const { t, i18n } = useTranslation(["notifications", "safety"]);
  const locale = normalizeLocale(i18n.language);
  const router = useRouter();
  const session = useSession();
  const userId = session?.user.id;
  const [items, setItems] = useState<NotificationItem[] | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const reload = useCallback(async () => {
    const page = await fetchNotificationPage(supabase);
    setItems((prev) => page.items.reduce(upsertNotification, prev ?? []));
  }, []);

  useEffect(() => {
    if (!userId) return;
    void fetchNotificationPage(supabase).then((page) => {
      setItems(page.items);
      setHasMore(page.hasMore);
    });
    return subscribeToNotifications(supabase, userId, (row, event) => {
      if (event === "UPDATE") {
        setItems((prev) =>
          (prev ?? []).map((n) => (n.id === row.id ? { ...n, read_at: row.read_at } : n)),
        );
        return;
      }
      void reload();
    });
  }, [userId, reload]);

  const days = useMemo(
    () => groupNotifications(items ?? [], new Date(), t("safety:unknownUser")),
    [items, t],
  );
  const theme = useThemeColors();
  const unread = (items ?? []).filter((n) => !n.read_at).length;

  const markRead = useCallback((ids: string[]) => {
    if (ids.length === 0) return;
    const now = new Date().toISOString();
    setItems((prev) =>
      (prev ?? []).map((n) => (ids.includes(n.id) ? { ...n, read_at: n.read_at ?? now } : n)),
    );
    void markNotificationsRead(supabase, ids).then(() => emitUnreadChanged());
  }, []);

  async function markAll() {
    const next = await applyMarkAllRead(items ?? [], () => markNotificationsRead(supabase));
    if (next) {
      setItems(next);
      emitUnreadChanged();
    }
  }

  async function loadMore() {
    const last = items?.[items.length - 1];
    if (!last || loadingMore || !hasMore) return;
    setLoadingMore(true);
    const page = await fetchNotificationPage(supabase, { before: last.created_at });
    setItems((prev) => page.items.reduce(upsertNotification, prev ?? []));
    setHasMore(page.hasMore);
    setLoadingMore(false);
  }

  async function refresh() {
    setRefreshing(true);
    const page = await fetchNotificationPage(supabase);
    setItems((prev) => page.items.reduce(upsertNotification, prev ?? []));
    setRefreshing(false);
  }

  const dayLabel = (day: string, bucket: "today" | "yesterday" | "earlier") =>
    bucket === "earlier"
      ? formatDate(`${day}T12:00:00+07:00`, locale)
      : t(`notifications:${bucket}`);

  if (items === null) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <SectionList
      className="flex-1 bg-canvas"
      contentContainerClassName="gap-2 p-4"
      testID="notification-list"
      sections={days.map((d) => ({ title: dayLabel(d.day, d.bucket), data: d.groups }))}
      keyExtractor={(g) => g.key}
      stickySectionHeadersEnabled={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} />}
      onEndReached={() => void loadMore()}
      onEndReachedThreshold={0.4}
      ListHeaderComponent={
        unread > 0 ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => void markAll()}
            testID="mark-all-read"
            className="min-h-touch flex-row items-center gap-2 self-end rounded-md border border-control px-4"
          >
            <Ionicons name="checkmark" size={18} color={theme.foreground} />
            <Text className="text-body font-semibold text-foreground">
              {t("safety:markAllRead")}
            </Text>
          </Pressable>
        ) : undefined
      }
      ListEmptyComponent={<EmptyState title={t("safety:notificationsEmpty")} />}
      renderSectionHeader={({ section }) => (
        <Text
          accessibilityRole="header"
          className="pb-1 pt-3 text-caption font-semibold uppercase text-muted"
        >
          {section.title}
        </Text>
      )}
      renderItem={({ item }) => (
        <Row
          group={item}
          locale={locale}
          onPress={() => {
            markRead(item.unreadIds);
            const route = mobileNotificationRoute(item.display.href);
            if (route) router.push(route as Href);
          }}
        />
      )}
      ListFooterComponent={
        hasMore ? (
          <Button
            variant="secondary"
            onPress={() => void loadMore()}
            loading={loadingMore}
            testID="notifications-load-more"
          >
            {t("notifications:loadMore")}
          </Button>
        ) : undefined
      }
    />
  );
}

function Row({
  group,
  locale,
  onPress,
}: {
  group: NotificationGroup;
  locale: "vi" | "en";
  onPress: () => void;
}) {
  const { t } = useTranslation(["notifications", "safety"]);
  const { display, latest, unread } = group;
  const actor = group.actors[0] ?? null;
  const name = actor?.name || t("safety:unknownUser");
  const tx = t as unknown as (k: string, o?: Record<string, unknown>) => string;
  const text = tx(display.textKey, { ...display.params, defaultValue: tx(display.fallbackKey) });
  const time = formatRelative(latest.created_at, locale);
  // At accessibility text sizes the title wraps in full and the New chip moves under the time,
  // so it no longer takes width from the title.
  const theme = useThemeColors();
  const stacked = isLargeText(useWindowDimensions().fontScale);
  const label = [unread ? t("notifications:unreadDot") : null, text, display.title, time]
    .filter(Boolean)
    .join(", ");
  const newChip = unread ? (
    <View
      testID="unread-dot"
      accessibilityLabel={t("notifications:unreadDot")}
      className={`rounded-full border border-success px-3 ${stacked ? "mt-1 self-start" : ""}`}
    >
      <Text className="text-caption font-semibold text-success">
        {t("notifications:unreadNew")}
      </Text>
    </View>
  ) : null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      testID="notification-row"
      className={`min-h-touch flex-row items-center gap-3 rounded-card border p-3 ${unread ? "border-primary bg-primary/10" : "border-border bg-card"}`}
    >
      {actor?.avatarUrl ? (
        <Image
          source={{ uri: actor.avatarUrl }}
          accessibilityLabel={name}
          className="h-11 w-11 rounded-full"
        />
      ) : actor ? (
        <Avatar name={name} />
      ) : (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          className="h-11 w-11 items-center justify-center rounded-full bg-secondary"
        >
          <Ionicons name="notifications-outline" size={22} color={theme.foreground} />
        </View>
      )}
      <View className="min-w-0 flex-1">
        <Text
          numberOfLines={stacked ? undefined : 2}
          className={unread ? "text-body font-semibold text-foreground" : "text-body text-muted"}
        >
          {text}
        </Text>
        {display.title ? (
          <Text numberOfLines={stacked ? undefined : 2} className="text-caption text-muted">
            {display.title}
          </Text>
        ) : null}
        <Text className="text-caption text-muted">{time}</Text>
        {stacked ? newChip : null}
      </View>
      {stacked ? null : newChip}
    </Pressable>
  );
}
