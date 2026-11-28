"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { fetchUnreadCount, subscribeToNotifications } from "@bsn/core";
import { getBrowserClient } from "../../lib/supabase/browser";
import { BellIcon } from "../icons";

export const NOTIFICATIONS_CHANGED = "bsn:notifications-changed";

/** Bell link with a live unread count (Realtime). */
export function NotificationBadge({ userId, label }: { userId: string; label: string }) {
  const [count, setCount] = useState(0);
  const active = usePathname().startsWith("/notifications");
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
      aria-current={active ? "page" : undefined}
      data-testid="notification-badge"
      className={`inline-flex min-h-touch min-w-touch items-center justify-center gap-1 rounded-full px-2 ${active ? "bg-primary text-primary-foreground" : "text-foreground"}`}
    >
      <BellIcon />
      {count > 0 ? (
        <span className="rounded-full bg-danger px-1.5 text-caption font-bold text-danger-foreground">
          {count}
        </span>
      ) : null}
    </Link>
  );
}
