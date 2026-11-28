"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { fetchUnreadCount, subscribeToNotifications } from "@bsn/core";
import { getBrowserClient } from "../../lib/supabase/browser";

export const NOTIFICATIONS_CHANGED = "bsn:notifications-changed";

/** Bell link with a live unread count (Realtime). */
export function NotificationBadge({ userId, label }: { userId: string; label: string }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const client = getBrowserClient();
    const refresh = () => void fetchUnreadCount(client).then(setCount);
    refresh();
    const unsubscribe = subscribeToNotifications(client, userId, refresh);
    // The inbox announces its own mark-as-read, so the count drops at once without waiting for Realtime.
    window.addEventListener(NOTIFICATIONS_CHANGED, refresh);
    return () => {
      window.removeEventListener(NOTIFICATIONS_CHANGED, refresh);
      unsubscribe();
    };
  }, [userId]);
  return (
    <Link
      href="/notifications"
      aria-label={count > 0 ? `${label} (${count})` : label}
      data-testid="notification-badge"
      className="relative inline-flex min-h-touch min-w-touch items-center justify-center text-body text-foreground"
    >
      <span aria-hidden>🔔</span>
      {count > 0 ? (
        <span className="absolute right-0 top-1 rounded-full bg-primary px-1.5 text-caption font-bold text-primary-foreground">
          {count}
        </span>
      ) : null}
    </Link>
  );
}
