"use client";

import { useEffect, useState } from "react";
import { Button, EmptyState, Heading, Screen } from "@bsn/ui/web";
import {
  fetchNotifications,
  markNotificationsRead,
  subscribeToNotifications,
  type NotificationRow,
} from "@bsn/core";
import { useTranslation } from "@bsn/i18n";
import { getBrowserClient } from "../../lib/supabase/browser";

export function NotificationInbox({ userId }: { userId: string }) {
  const { t, i18n } = useTranslation("safety");
  const [items, setItems] = useState<NotificationRow[] | null>(null);

  useEffect(() => {
    const client = getBrowserClient();
    void fetchNotifications(client).then(setItems);
    return subscribeToNotifications(client, userId, (row) =>
      setItems((prev) => [row, ...(prev ?? []).filter((n) => n.id !== row.id)]),
    );
  }, [userId]);

  const unread = (items ?? []).filter((n) => !n.read_at).length;

  async function markAll() {
    if (await markNotificationsRead(getBrowserClient())) {
      const now = new Date().toISOString();
      setItems((prev) => (prev ?? []).map((n) => ({ ...n, read_at: n.read_at ?? now })));
    }
  }

  return (
    <Screen>
      <Heading level={1}>{t("notifications")}</Heading>
      {items && items.length === 0 ? (
        <EmptyState title={t("notificationsEmpty")} />
      ) : (
        <>
          {unread > 0 ? (
            <Button variant="secondary" onPress={() => void markAll()} testID="mark-all-read">
              {t("markAllRead")}
            </Button>
          ) : null}
          <ul className="flex flex-col gap-2" data-testid="notification-list">
            {(items ?? []).map((n) => (
              <li
                key={n.id}
                data-unread={n.read_at ? "false" : "true"}
                className={`rounded-md border border-border p-3 text-body ${n.read_at ? "text-muted" : "font-semibold text-foreground"}`}
              >
                {typeof (n.data as { event?: string }).event === "string" &&
                i18n.exists(`clubs:notif.${(n.data as { event: string }).event}`)
                  ? (i18n.t as unknown as (k: string) => string)(
                      `clubs:notif.${(n.data as { event: string }).event}`,
                    )
                  : t(`type.${n.type}` as "type.invite")}
                {typeof (n.data as { title?: string }).title === "string" &&
                (n.data as { title: string }).title
                  ? ` — ${(n.data as { title: string }).title}`
                  : ""}
              </li>
            ))}
          </ul>
        </>
      )}
    </Screen>
  );
}
