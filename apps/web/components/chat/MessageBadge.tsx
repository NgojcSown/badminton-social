"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { fetchUnreadMessageTotal, subscribeToInbox, unreadLabel } from "@bsn/core";
import { getBrowserClient } from "../../lib/supabase/browser";

/** Chat link with a live unread-message count (Realtime), correct across devices. */
export function MessageBadge({ userId, label }: { userId: string; label: string }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const client = getBrowserClient();
    const refresh = () => void fetchUnreadMessageTotal(client).then(setCount);
    refresh();
    return subscribeToInbox(client, userId, refresh);
  }, [userId]);
  return (
    <Link
      href="/messages"
      aria-label={count > 0 ? `${label} (${count})` : label}
      data-testid="message-badge"
      className="relative inline-flex min-h-touch min-w-touch items-center justify-center text-body text-foreground"
    >
      <span aria-hidden>💬</span>
      {count > 0 ? (
        <span
          data-testid="message-badge-count"
          className="absolute right-0 top-1 rounded-full bg-primary px-1.5 text-caption font-bold text-primary-foreground"
        >
          {unreadLabel(count)}
        </span>
      ) : null}
    </Link>
  );
}
