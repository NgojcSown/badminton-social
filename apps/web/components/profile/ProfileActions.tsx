"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@bsn/ui/web";
import { blockUser, followUser, reportContent, startConversation, unfollowUser } from "@bsn/core";
import { useTranslation } from "@bsn/i18n";
import { Menu } from "../ui/Menu";
import { ConfirmDialog } from "../ui/ConfirmDialog";
import { getBrowserClient } from "../../lib/supabase/browser";

/** Follow / block / report controls on someone else's profile. */
export function ProfileActions({
  viewerId,
  targetId,
  targetName,
  following,
}: {
  viewerId: string;
  targetId: string;
  targetName?: string | null;
  following: boolean;
}) {
  const { t } = useTranslation("player");
  const { t: tChat } = useTranslation("chat");
  const { t: tm } = useTranslation("manage");
  const router = useRouter();
  const [isFollowing, setIsFollowing] = useState(following);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmBlock, setConfirmBlock] = useState(false);
  const client = getBrowserClient();

  async function toggleFollow() {
    setBusy(true);
    setMessage(null);
    const ok = isFollowing
      ? await unfollowUser(client, viewerId, targetId)
      : await followUser(client, viewerId, targetId);
    setBusy(false);
    if (!ok) return setMessage(t("followFailed"));
    setIsFollowing(!isFollowing);
    router.refresh();
  }

  async function openChat() {
    setBusy(true);
    const r = await startConversation(client, targetId);
    setBusy(false);
    if (r.ok) router.push(`/messages/${r.id}`);
    else setMessage(tChat(`error.${r.error}` as "error.network"));
  }

  async function block() {
    setConfirmBlock(false);
    if (!(await blockUser(client, viewerId, targetId))) return setMessage(t("followFailed"));
    router.replace("/feed");
    router.refresh();
  }

  async function report() {
    const ok = await reportContent(client, {
      reporterId: viewerId,
      targetType: "user",
      targetId,
      reason: "inappropriate",
    });
    setMessage(ok ? t("reported") : t("followFailed"));
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <Button
          variant={isFollowing ? "secondary" : "primary"}
          loading={busy}
          loadingLabel={isFollowing ? t("unfollow") : t("follow")}
          onPress={() => void toggleFollow()}
          testID="follow-toggle"
        >
          {isFollowing ? t("unfollow") : t("follow")}
        </Button>
        <Button variant="secondary" onPress={() => void openChat()} testID="message-user">
          {tChat("message")}
        </Button>
        <Menu
          label={t("moreActions")}
          testID="profile-more"
          align="left"
          items={[
            {
              key: "report",
              label: t("report"),
              onSelect: () => void report(),
              testID: "report-user",
            },
            {
              key: "block",
              label: t("block"),
              danger: true,
              onSelect: () => setConfirmBlock(true),
              testID: "block-user",
            },
          ]}
        />
      </div>
      <ConfirmDialog
        open={confirmBlock}
        title={tm("blockUser.title", { name: targetName || tm("unnamedUser") })}
        description={tm("blockUser.description")}
        confirmLabel={tm("blockUser.confirm")}
        cancelLabel={tm("cancel")}
        onConfirm={() => void block()}
        onCancel={() => setConfirmBlock(false)}
      />
      {message ? (
        <p role="status" className="text-body text-muted" data-testid="profile-message">
          {message}
        </p>
      ) : null}
    </div>
  );
}
