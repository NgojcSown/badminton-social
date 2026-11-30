"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FEED_TABS, fetchFeed, type FeedCursor, type FeedPost, type FeedTab } from "@bsn/core";
import { Button, EmptyState, Heading } from "@bsn/ui/web";
import { useTranslation } from "@bsn/i18n";
import { getBrowserClient } from "../../lib/supabase/browser";
import { Composer } from "./Composer";
import { PostCard } from "./PostCard";

export function FeedView({ userId }: { userId: string }) {
  const { t } = useTranslation("feed");
  const client = getBrowserClient();
  const [tab, setTab] = useState<FeedTab>("following");
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [next, setNext] = useState<FeedCursor | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  // Guards against a slow response of a previous tab/refresh overwriting the current one.
  const generation = useRef(0);

  const load = useCallback(
    async (target: FeedTab, cursor: FeedCursor | null) => {
      const gen = cursor ? generation.current : ++generation.current;
      setLoading(true);
      setFailed(false);
      const page = await fetchFeed(client, target, cursor).catch(() => null);
      if (gen !== generation.current) return;
      setLoading(false);
      if (!page) return setFailed(true);
      setPosts((prev) => {
        if (!cursor) return page.posts;
        const seen = new Set(prev.map((p) => p.id));
        return [...prev, ...page.posts.filter((p) => !seen.has(p.id))];
      });
      setNext(page.next);
    },
    [client],
  );

  useEffect(() => {
    setPosts([]);
    setNext(null);
    void load(tab, null);
  }, [tab, load]);

  return (
    <div className="mx-auto flex w-full max-w-[720px] flex-col gap-4 px-4 py-6">
      <Heading level={1}>{t("title")}</Heading>
      <Composer userId={userId} onPosted={() => void load(tab, null)} />
      <div role="tablist" aria-label={t("title")} className="flex gap-2">
        {FEED_TABS.map((k) => (
          <button
            key={k}
            role="tab"
            type="button"
            aria-selected={tab === k}
            data-testid={`tab-${k}`}
            onClick={() => setTab(k)}
            className={`min-h-touch rounded-full border px-4 text-label font-semibold transition-colors duration-m-fast focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
              tab === k
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-foreground"
            }`}
          >
            {t(k === "following" ? "tabFollowing" : "tabNear")}
          </button>
        ))}
      </div>

      <ul className="flex flex-col gap-3" data-testid="feed-list">
        {posts.map((p) => (
          <li key={p.id}>
            <PostCard
              post={p}
              userId={userId}
              onDeleted={(id) => setPosts((all) => all.filter((x) => x.id !== id))}
            />
          </li>
        ))}
      </ul>

      {failed ? (
        <div role="alert" className="flex items-center gap-2">
          <span className="text-body text-danger">{t("loadFailed")}</span>
          <Button variant="secondary" onPress={() => void load(tab, next)}>
            {t("retry")}
          </Button>
        </div>
      ) : null}
      {!loading && !failed && posts.length === 0 ? (
        <EmptyState
          title={t("empty")}
          description={t(tab === "following" ? "emptyFollowing" : "emptyNear")}
        />
      ) : null}
      {next ? (
        <Button
          variant="secondary"
          loading={loading}
          loadingLabel={t("loadMore")}
          onPress={() => void load(tab, next)}
          testID="feed-load-more"
        >
          {t("loadMore")}
        </Button>
      ) : null}
    </div>
  );
}
