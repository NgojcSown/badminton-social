"use client";

import Link from "next/link";
import { useState } from "react";
import { Button, EmptyState } from "@bsn/ui/web";
import { moderate, postImageUrl, type ModerationAction, type ReportCard } from "@bsn/core";
import { formatDateTime, formatRelative, normalizeLocale, useTranslation } from "@bsn/i18n";
import { ConfirmDialog, dangerOutlineClass } from "../ui/ConfirmDialog";
import { getBrowserClient } from "../../lib/supabase/browser";
import { useHydrated } from "../../lib/use-hydrated";

type Destructive = "remove_content" | "ban_user";

export function ReportQueue({ initial, tab }: { initial: ReportCard[]; tab: "open" | "done" }) {
  const { t, i18n } = useTranslation("safety");
  const { t: tm } = useTranslation("manage");
  const locale = normalizeLocale(i18n.language);
  // Relative time depends on the clock, so the server HTML and hydration render the absolute
  // date and the relative one replaces it after hydration (otherwise React #418, W-7).
  const hydrated = useHydrated();
  const [cards, setCards] = useState(initial);
  const [busy, setBusy] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  // The report whose destructive action awaits confirmation (the dialog collects the reason).
  const [confirming, setConfirming] = useState<{ id: string; action: Destructive } | null>(null);

  async function act(card: ReportCard, action: ModerationAction, reason?: string) {
    setBusy(card.report.id);
    setFailed(false);
    if (await moderate(getBrowserClient(), action, card.report.id, reason)) {
      setCards((prev) => prev.filter((c) => c.report.id !== card.report.id));
      setConfirming(null);
    } else {
      setFailed(true);
    }
    setBusy(null);
  }

  const confirmingCard = confirming ? cards.find((c) => c.report.id === confirming.id) : undefined;
  const target =
    confirming && confirmingCard ? { action: confirming.action, card: confirmingCard } : null;

  if (cards.length === 0)
    return <EmptyState title={tab === "open" ? t("adminEmpty") : t("doneEmpty")} />;

  return (
    <>
      {failed ? (
        <p role="alert" className="text-body text-danger">
          {t("actionFailed")}
        </p>
      ) : null}
      <ul className="flex flex-col gap-3" data-testid="report-queue">
        {cards.map((c) => {
          const r = c.report;
          const isContent = r.target_type === "post" || r.target_type === "comment";
          const name = (p: { name: string } | null) => p?.name || t("unknownUser");
          return (
            <li
              key={r.id}
              className="flex flex-col gap-2 rounded-card border border-border bg-card p-3 shadow-e1"
              data-testid="report-item"
            >
              <p className="text-body font-semibold">
                {t(`target.${r.target_type}` as "target.user")} ·{" "}
                {t(`reason.${r.reason}` as "reason.spam")}
                {c.sameItemCount > 1 ? (
                  <span
                    className="ml-2 rounded-full bg-danger px-2 text-caption font-bold text-danger-foreground"
                    data-testid="report-count"
                  >
                    {t("reportCount", { count: c.sameItemCount })}
                  </span>
                ) : null}
              </p>
              {r.target_type === "post" || r.target_type === "comment" ? (
                <blockquote
                  className="rounded-md bg-secondary p-2 text-body text-secondary-foreground"
                  data-testid="report-excerpt"
                >
                  {c.excerpt ?? <span className="text-muted">{t("contentUnavailable")}</span>}
                  {c.image ? (
                    <img
                      src={postImageUrl(getBrowserClient(), c.image)}
                      alt=""
                      loading="lazy"
                      className="mt-2 h-20 w-20 rounded-md object-cover"
                    />
                  ) : null}
                </blockquote>
              ) : null}
              {r.details ? <p className="text-body text-muted">{r.details}</p> : null}
              <p className="text-caption text-muted" data-testid="report-meta">
                {c.author ? (
                  <>
                    {t("author")}:{" "}
                    <Link href={`/players/${c.author.id}`} className="text-primary underline">
                      {name(c.author)}
                    </Link>
                    {" · "}
                  </>
                ) : null}
                {t("reportedBy")}: {name(c.reporter)} ·{" "}
                <time dateTime={r.created_at} title={formatDateTime(r.created_at, locale)}>
                  {hydrated
                    ? formatRelative(r.created_at, locale)
                    : formatDateTime(r.created_at, locale)}
                </time>
                {tab === "done"
                  ? ` · ${r.status === "dismissed" ? t("statusDismissed") : t("statusActioned")}`
                  : ""}
              </p>
              {c.href ? (
                <Link
                  href={c.href}
                  aria-label={t("viewAria")}
                  className="inline-flex min-h-touch items-center text-body font-semibold text-primary underline"
                  data-testid={`view-${r.id}`}
                >
                  {t("view")}
                </Link>
              ) : null}
              {tab === "open" ? (
                <div className="flex flex-wrap gap-2">
                  {isContent ? (
                    <Button
                      loading={busy === r.id}
                      loadingLabel={t("action.hide_content")}
                      onPress={() => void act(c, "hide_content")}
                      testID={`hide_content-${r.id}`}
                    >
                      {t("action.hide_content")}
                    </Button>
                  ) : null}
                  <Button
                    variant="secondary"
                    loading={busy === r.id}
                    loadingLabel={t("action.dismiss")}
                    onPress={() => void act(c, "dismiss")}
                    testID={`dismiss-${r.id}`}
                  >
                    {t("action.dismiss")}
                  </Button>
                  {isContent ? (
                    <button
                      type="button"
                      className={dangerOutlineClass}
                      onClick={() => setConfirming({ id: r.id, action: "remove_content" })}
                      data-testid={`remove_content-${r.id}`}
                    >
                      {t("action.remove_content")}
                    </button>
                  ) : null}
                  {c.author ? (
                    <button
                      type="button"
                      className={dangerOutlineClass}
                      onClick={() => setConfirming({ id: r.id, action: "ban_user" })}
                      data-testid={`ban_user-${r.id}`}
                    >
                      {t("action.ban_user")}
                    </button>
                  ) : null}
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
      {target ? (
        <ConfirmDialog
          open
          title={tm(`moderation.${target.action}.title`, {
            name: target.card.author?.name || t("unknownUser"),
          })}
          confirmLabel={tm(`moderation.${target.action}.confirm`)}
          cancelLabel={tm("cancel")}
          reason={{
            label: tm("moderation.reasonLabel"),
            hint: tm("moderation.reasonHint"),
            required: true,
            maxLength: 500,
          }}
          busy={busy === target.card.report.id}
          onConfirm={(reason) => void act(target.card, target.action, reason)}
          onCancel={() => setConfirming(null)}
        />
      ) : null}
    </>
  );
}
