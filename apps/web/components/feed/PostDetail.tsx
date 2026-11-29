"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { FeedPost } from "@bsn/core";
import { Screen } from "@bsn/ui/web";
import { useTranslation } from "@bsn/i18n";
import { PostCard } from "./PostCard";

export function PostDetail({ post, userId }: { post: FeedPost; userId: string }) {
  const { t } = useTranslation("feed");
  const router = useRouter();
  return (
    <Screen>
      <Link href="/feed" className="text-body font-semibold text-primary">
        {t("backToFeed")}
      </Link>
      <PostCard
        post={post}
        userId={userId}
        commentsOpen
        onDeleted={() => router.replace("/feed")}
      />
    </Screen>
  );
}
