"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  avatarUrl,
  fetchConversations,
  subscribeToInbox,
  timeAgo,
  unreadLabel,
  type ConversationSummary,
} from "@bsn/core";
import { Avatar, EmptyState, Heading } from "@bsn/ui/web";
import { useTranslation } from "@bsn/i18n";
import { getBrowserClient } from "../../lib/supabase/browser";

export function ChatInbox({ userId, activeId }: { userId: string; activeId?: string | null }) {
  const { t, i18n } = useTranslation("chat");
  const locale = i18n.language === "en" ? "en" : "vi";
  const [rows, setRows] = useState<ConversationSummary[] | null>(null);
  const [query, setQuery] = useState("");
  const client = getBrowserClient();
  const load = useCallback(() => void fetchConversations(client).then(setRows), [client]);
  useEffect(() => {
    load();
    return subscribeToInbox(client, userId, load);
  }, [client, userId, load]);

  // Case-insensitive match on the other person's name and the last message (same as mobile).
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows ?? [];
    return (rows ?? []).filter((c) =>
      `${c.other_name ?? ""} ${c.last_body ?? ""}`.toLowerCase().includes(q),
    );
  }, [rows, query]);

  return (
    <div className="flex flex-col gap-4">
      <Heading level={1}>{t("title")}</Heading>
      {rows && rows.length === 0 ? null : (
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("searchPlaceholder")}
          aria-label={t("searchPlaceholder")}
          data-testid="conversation-search"
          className="min-h-touch w-full rounded-full border border-control bg-background px-4 text-body text-foreground placeholder:text-muted"
        />
      )}
      {rows && rows.length === 0 ? (
        <EmptyState title={t("empty")} description={t("emptyHint")} />
      ) : rows && shown.length === 0 ? (
        <p className="text-body text-muted" data-testid="conversation-no-matches">
          {t("noMatches")}
        </p>
      ) : (
        <ul className="flex flex-col gap-2" data-testid="conversation-list">
          {shown.map((c) => {
            const src = avatarUrl(client, c.other_avatar);
            const preview = c.last_has_image && !c.last_body ? t("imageSent") : (c.last_body ?? "");
            return (
              <li key={c.id}>
                <Link
                  href={`/messages/${c.id}`}
                  data-testid="conversation-item"
                  aria-current={c.id === activeId ? "page" : undefined}
                  className={`flex min-h-touch items-center gap-3 rounded-card border p-3 shadow-e1 ${
                    c.id === activeId ? "border-primary bg-secondary" : "border-border bg-card"
                  }`}
                >
                  {src ? (
                    <img src={src} alt="" className="h-11 w-11 rounded-full object-cover" />
                  ) : (
                    <Avatar name={c.other_name ?? ""} />
                  )}
                  {/* Time on the name line, so the preview gets the full width; a row with no
                      message yet still has its second line (audit E W15). */}
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="flex items-baseline gap-2">
                      <span className="min-w-0 flex-1 truncate text-body font-semibold">
                        {c.other_name}
                      </span>
                      <span className="shrink-0 text-caption text-muted">
                        {timeAgo(c.last_at, locale)}
                      </span>
                    </span>
                    <span className="flex items-center gap-2">
                      <span
                        data-testid="conversation-preview"
                        className={`min-w-0 flex-1 truncate text-caption ${c.unread_count > 0 ? "font-bold text-foreground" : "text-muted"}`}
                      >
                        {preview ? (
                          <>
                            {c.last_sender === userId ? t("you") : ""}
                            {preview}
                          </>
                        ) : (
                          t("noPreview")
                        )}
                      </span>
                      {c.unread_count > 0 ? (
                        <span
                          aria-label={t("unread", { count: c.unread_count })}
                          data-testid="conversation-unread"
                          className="shrink-0 rounded-full bg-primary px-2 text-caption font-bold text-primary-foreground"
                        >
                          {unreadLabel(c.unread_count)}
                        </span>
                      ) : null}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
