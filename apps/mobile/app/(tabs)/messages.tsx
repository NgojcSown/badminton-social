import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import {
  avatarUrl,
  fetchConversations,
  subscribeToInbox,
  timeAgo,
  unreadLabel,
  type ConversationSummary,
} from "@bsn/core";
import { Avatar, EmptyState } from "@bsn/ui/native";
import { useTranslation } from "@bsn/i18n";
import { useSession } from "../../lib/auth";
import { supabase } from "../../lib/supabase";
import { isLargeText } from "../../lib/large-text";
import { listState } from "../../lib/list-state";
import { useTabBarInset } from "../../lib/tab-bar-inset";
import { useThemeColors } from "../../lib/theme";

export default function MessagesScreen() {
  const tabInset = useTabBarInset();
  // At accessibility text sizes the time would take the row and cut the name to one letter: stack it.
  const stacked = isLargeText(useWindowDimensions().fontScale);
  const { t, i18n } = useTranslation("chat");
  const locale = i18n.language === "en" ? "en" : "vi";
  const router = useRouter();
  const userId = useSession()?.user.id;
  const [rows, setRows] = useState<ConversationSummary[] | null>(null);
  const load = useCallback(() => void fetchConversations(supabase).then(setRows), []);
  useFocusEffect(load);
  useEffect(() => (userId ? subscribeToInbox(supabase, userId, load) : undefined), [userId, load]);

  const theme = useThemeColors();
  const [query, setQuery] = useState("");
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows ?? [];
    return (rows ?? []).filter((c) =>
      `${c.other_name ?? ""} ${c.last_body ?? ""}`.toLowerCase().includes(q),
    );
  }, [rows, query]);

  const state = listState(rows);
  if (state === "loading") {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <ActivityIndicator />
      </View>
    );
  }
  if (state === "empty") {
    return (
      <View className="flex-1 bg-canvas p-4">
        <EmptyState title={t("empty")} description={t("emptyHint")} />
      </View>
    );
  }
  return (
    <FlatList
      className="flex-1 bg-canvas"
      contentContainerStyle={{ paddingBottom: tabInset }}
      contentContainerClassName="gap-2 px-4 pt-4"
      data={shown}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        <View className="min-h-touch flex-row items-center gap-2 rounded-md border border-control bg-background px-3">
          <Ionicons name="search" size={18} color={theme.muted} />
          <TextInput
            testID="conversation-search"
            value={query}
            onChangeText={setQuery}
            placeholder={t("searchPlaceholder")}
            placeholderTextColor={theme.muted}
            accessibilityLabel={t("searchPlaceholder")}
            returnKeyType="search"
            autoCorrect={false}
            className="min-h-touch flex-1 text-body text-foreground"
          />
        </View>
      }
      ListEmptyComponent={<EmptyState title={t("noMatches")} />}
      keyExtractor={(c) => c.id}
      renderItem={({ item: c }) => {
        const src = avatarUrl(supabase, c.other_avatar);
        const preview = c.last_has_image && !c.last_body ? t("imageSent") : (c.last_body ?? "");
        const meta = (
          <View className={stacked ? "flex-row flex-wrap items-center gap-2" : "items-end gap-1"}>
            <Text className="text-caption text-muted">{timeAgo(c.last_at, locale)}</Text>
            {c.unread_count > 0 ? (
              <Text
                testID="conversation-unread"
                className="rounded-full bg-primary px-2 text-caption font-bold text-primary-foreground"
              >
                {unreadLabel(c.unread_count)}
              </Text>
            ) : null}
          </View>
        );
        return (
          <Pressable
            testID="conversation-item"
            accessibilityRole="button"
            onPress={() => router.push(`/chat/${c.id}`)}
            className={`min-h-touch flex-row items-center gap-3 rounded-card border p-3 ${c.unread_count > 0 ? "border-primary bg-primary/10" : "border-border bg-card"}`}
          >
            {src ? (
              <Image source={{ uri: src }} className="h-11 w-11 rounded-full" />
            ) : (
              <Avatar name={c.other_name ?? ""} />
            )}
            <View className="min-w-0 flex-1">
              <Text
                className="text-body font-semibold text-foreground"
                numberOfLines={stacked ? undefined : 1}
              >
                {c.other_name}
              </Text>
              <Text
                className={`text-caption ${c.unread_count > 0 ? "font-bold text-foreground" : "text-muted"}`}
                numberOfLines={stacked ? 2 : 1}
              >
                {(c.last_sender === userId ? t("you") : "") + preview}
              </Text>
              {stacked ? meta : null}
            </View>
            {stacked ? null : meta}
          </Pressable>
        );
      }}
    />
  );
}
