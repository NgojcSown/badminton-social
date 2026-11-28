"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { fetchUnreadMessageTotal, subscribeToInbox, unreadLabel } from "@bsn/core";
import { getBrowserClient } from "../../lib/supabase/browser";
import { ChatIcon } from "../icons";

/** Chat link with a live unread-message count (Realtime), correct across devices. */
export function MessageBadge({ userId, label }: { userId: string; label: string }) {
  const [count, setCount] = useState(0);
  const active = usePathname().startsWith("/messages");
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
      aria-current={active ? "page" : undefined}
      data-testid="message-badge"
      className={`inline-flex min-h-touch min-w-touch items-center justify-center gap-1 rounded-full px-2 ${active ? "bg-primary text-primary-foreground" : "text-foreground"}`}
    >
      <ChatIcon />
      {count > 0 ? (
        <span
          data-testid="message-badge-count"
          className="rounded-full bg-danger px-1.5 text-caption font-bold text-danger-foreground"
        >
          {unreadLabel(count)}
        </span>
      ) : null}
    </Link>
  );
}
