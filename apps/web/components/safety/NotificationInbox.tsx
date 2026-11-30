"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Avatar, Button, EmptyState, Heading, Screen } from "@bsn/ui/web";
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
import { CheckIcon } from "../icons";
import { getBrowserClient } from "../../lib/supabase/browser";
import { NOTIFICATIONS_CHANGED } from "./NotificationBadge";

export function NotificationInbox({ userId }: { userId: string }) {
  const { t, i18n } = useTranslation(["notifications", "safety"]);
  const locale = normalizeLocale(i18n.language);
  const [items, setItems] = useState<NotificationItem[] | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    const client = getBrowserClient();
    void fetchNotificationPage(client).then((page) => {
      setItems(page.items);
      setHasMore(page.hasMore);
    });
    return subscribeToNotifications(client, userId, (row, event) => {
      if (event === "UPDATE") {
        setItems((prev) =>
          (prev ?? []).map((n) => (n.id === row.id ? { ...n, read_at: row.read_at } : n)),
        );
        return;
      }
      // The Realtime row has no actor: reload the first page and merge what is new.
      void fetchNotificationPage(client).then((page) =>
        setItems((prev) => page.items.reduce(upsertNotification, prev ?? [])),
      );
    });
  }, [userId]);

  const groups = useMemo(
    () => groupNotifications(items ?? [], new Date(), t("safety:unknownUser")),
    [items, t],
  );
  const unread = (items ?? []).filter((n) => !n.read_at).length;

  const markRead = useCallback((ids: string[]) => {
    if (ids.length === 0) return;
    const now = new Date().toISOString();
    setItems((prev) =>
      (prev ?? []).map((n) => (ids.includes(n.id) ? { ...n, read_at: n.read_at ?? now } : n)),
    );
    void markNotificationsRead(getBrowserClient(), ids).then(() =>
      window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED)),
    );
  }, []);

  async function markAll() {
    if (await markNotificationsRead(getBrowserClient())) {
      window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED));
      const now = new Date().toISOString();
      setItems((prev) => (prev ?? []).map((n) => ({ ...n, read_at: n.read_at ?? now })));
    }
  }

  async function loadMore() {
    const last = items?.[items.length - 1];
    if (!last || loadingMore) return;
    setLoadingMore(true);
    const page = await fetchNotificationPage(getBrowserClient(), { before: last.created_at });
    setItems((prev) => page.items.reduce(upsertNotification, prev ?? []));
    setHasMore(page.hasMore);
    setLoadingMore(false);
  }

  const dayLabel = (day: string, bucket: "today" | "yesterday" | "earlier") =>
    bucket === "earlier"
      ? formatDate(`${day}T12:00:00+07:00`, locale)
      : t(`notifications:${bucket}`);

  return (
    <Screen>
      <Heading level={1}>{t("safety:notifications")}</Heading>
      {items && items.length === 0 ? (
        <EmptyState title={t("safety:notificationsEmpty")} />
      ) : (
        <>
          {unread > 0 ? (
            <button
              type="button"
              onClick={() => void markAll()}
              data-testid="mark-all-read"
              className="inline-flex min-h-touch items-center gap-2 self-start rounded-full border border-border bg-card px-4 text-label font-semibold text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <CheckIcon />
              {t("safety:markAllRead")}
            </button>
          ) : null}
          <div className="flex flex-col gap-4" data-testid="notification-list">
            {groups.map((day) => (
              <section key={day.day} aria-label={dayLabel(day.day, day.bucket)}>
                <h2 className="mb-2 text-caption font-semibold uppercase text-muted">
                  {dayLabel(day.day, day.bucket)}
                </h2>
                <ul className="flex flex-col gap-2">
                  {day.groups.map((g) => (
                    <NotificationRowItem
                      key={g.key}
                      group={g}
                      locale={locale}
                      onOpen={() => markRead(g.unreadIds)}
                    />
                  ))}
                </ul>
              </section>
            ))}
          </div>
          {hasMore ? (
            <Button
              variant="secondary"
              onPress={() => void loadMore()}
              loading={loadingMore}
              testID="notifications-load-more"
            >
              {t("notifications:loadMore")}
            </Button>
          ) : null}
        </>
      )}
    </Screen>
  );
}

function NotificationRowItem({
  group,
  locale,
  onOpen,
}: {
  group: NotificationGroup;
  locale: "vi" | "en";
  onOpen: () => void;
}) {
  const { t } = useTranslation(["notifications", "safety"]);
  const { display, latest, unread } = group;
  const actor = group.actors[0] ?? null;
  const name = actor?.name || t("safety:unknownUser");
  // Keys come from the core helper as plain strings, so bypass the typed-key overloads.
  const tx = t as unknown as (k: string, o?: Record<string, unknown>) => string;
  const text = tx(display.textKey, { ...display.params, defaultValue: tx(display.fallbackKey) });
  const content = (
    <>
      {actor?.avatarUrl ? (
        <img
          src={actor.avatarUrl}
          alt=""
          className="h-10 w-10 shrink-0 rounded-full object-cover"
        />
      ) : (
        <Avatar name={name} />
      )}
      <span className="min-w-0 flex-1">
        <span
          className={`block line-clamp-2 ${unread ? "font-semibold text-foreground" : "text-muted"}`}
        >
          {text}
          {display.title ? (
            <span className="font-normal text-muted"> · {display.title}</span>
          ) : null}
        </span>
        <span className="block text-caption text-muted">
          {formatRelative(latest.created_at, locale)}
        </span>
      </span>
      {unread ? (
        <span
          role="img"
          aria-label={t("notifications:unreadDot")}
          data-testid="unread-dot"
          className="shrink-0 self-start rounded-full border border-primary bg-card px-2 text-caption font-semibold text-primary"
        >
          {t("notifications:unreadNew")}
        </span>
      ) : null}
    </>
  );
  const cls =
    "flex min-h-touch w-full items-center gap-3 rounded-card border border-border bg-card p-4 text-left text-body shadow-e1 hover:bg-secondary";
  return (
    <li data-unread={unread ? "true" : "false"} data-testid="notification-row">
      {display.href ? (
        <Link href={display.href} onClick={onOpen} className={cls}>
          {content}
        </Link>
      ) : (
        <button type="button" onClick={onOpen} className={cls}>
          {content}
        </button>
      )}
    </li>
  );
}
