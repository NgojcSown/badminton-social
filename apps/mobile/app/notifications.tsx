import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { Button, EmptyState, Screen } from "@bsn/ui/native";
import {
  fetchNotifications,
  markNotificationsRead,
  subscribeToNotifications,
  type NotificationRow,
} from "@bsn/core";
import { useTranslation } from "@bsn/i18n";
import { useSession } from "../lib/auth";
import { applyMarkAllRead } from "../lib/mark-all-read";
import { emitUnreadChanged } from "../lib/nav-badge";
import { supabase } from "../lib/supabase";

export default function NotificationsScreen() {
  const { t } = useTranslation("safety");
  const session = useSession();
  const userId = session?.user.id;
  const [items, setItems] = useState<NotificationRow[]>([]);

  useEffect(() => {
    if (!userId) return;
    void fetchNotifications(supabase).then(setItems);
    return subscribeToNotifications(supabase, userId, (row) =>
      setItems((prev) => [row, ...prev.filter((n) => n.id !== row.id)]),
    );
  }, [userId]);

  async function markAll() {
    const next = await applyMarkAllRead(items, () => markNotificationsRead(supabase));
    if (next) {
      setItems(next);
      emitUnreadChanged();
    }
  }

  return (
    <Screen>
      {items.length === 0 ? (
        <EmptyState title={t("notificationsEmpty")} />
      ) : (
        <>
          {items.some((n) => !n.read_at) ? (
            <Button variant="secondary" onPress={() => void markAll()} testID="mark-all-read">
              {t("markAllRead")}
            </Button>
          ) : null}
          <View testID="notification-list">
            {items.map((n) => (
              <Text
                key={n.id}
                className={`py-2 text-body ${n.read_at ? "text-muted" : "font-semibold text-foreground"}`}
              >
                {t(`type.${n.type}` as "type.invite")}
              </Text>
            ))}
          </View>
        </>
      )}
    </Screen>
  );
}
