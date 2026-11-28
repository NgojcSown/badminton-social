"use client";

import Link from "next/link";
import { useState } from "react";
import { Button, EmptyState } from "@bsn/ui/web";
import { moderate, postImageUrl, type ModerationAction, type ReportCard } from "@bsn/core";
import { useTranslation } from "@bsn/i18n";
import { getBrowserClient } from "../../lib/supabase/browser";

type Destructive = "remove_content" | "ban_user";

const dangerClass =
  "inline-flex min-h-touch items-center justify-center rounded-md border border-danger px-4 text-body font-semibold text-danger focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger disabled:opacity-50";

function relativeTime(iso: string, locale: string): string {
  const mins = Math.round((new Date(iso).getTime() - Date.now()) / 60_000);
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  if (Math.abs(mins) < 60) return rtf.format(mins, "minute");
  if (Math.abs(mins) < 60 * 24) return rtf.format(Math.round(mins / 60), "hour");
  return rtf.format(Math.round(mins / (60 * 24)), "day");
}

export function ReportQueue({ initial, tab }: { initial: ReportCard[]; tab: "open" | "done" }) {
  const { t, i18n } = useTranslation("safety");
  const [cards, setCards] = useState(initial);
  const [busy, setBusy] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  // The report whose destructive action awaits a reason, with the typed reason.
  const [confirming, setConfirming] = useState<{
    id: string;
    action: Destructive;
    reason: string;
  } | null>(null);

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
          const pending = confirming?.id === r.id ? confirming : null;
          return (
            <li
              key={r.id}
              className="flex flex-col gap-2 rounded-md border border-border p-3"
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
                {t("reportedBy")}: {name(c.reporter)} · {relativeTime(r.created_at, i18n.language)}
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
                pending ? (
                  <div className="flex flex-col gap-2" role="group" data-testid="confirm-panel">
                    <p className="text-body font-semibold">{t(`confirmTitle.${pending.action}`)}</p>
                    <label className="flex flex-col gap-1 text-body">
                      {t("reasonLabel")}
                      <textarea
                        value={pending.reason}
                        onChange={(e) => setConfirming({ ...pending, reason: e.target.value })}
                        maxLength={500}
                        rows={2}
                        className="rounded-md border border-border p-2"
                        data-testid="reason-input"
                      />
                    </label>
                    <p className="text-caption text-muted">{t("reasonHint")}</p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        className={dangerClass}
                        disabled={busy === r.id || pending.reason.trim() === ""}
                        onClick={() => void act(c, pending.action, pending.reason.trim())}
                        data-testid="confirm-action"
                      >
                        {t("confirm")}: {t(`action.${pending.action}`)}
                      </button>
                      <Button variant="ghost" onPress={() => setConfirming(null)}>
                        {t("cancel")}
                      </Button>
                    </div>
                  </div>
                ) : (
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
                        className={dangerClass}
                        onClick={() =>
                          setConfirming({ id: r.id, action: "remove_content", reason: "" })
                        }
                        data-testid={`remove_content-${r.id}`}
                      >
                        {t("action.remove_content")}
                      </button>
                    ) : null}
                    {c.author ? (
                      <button
                        type="button"
                        className={dangerClass}
                        onClick={() => setConfirming({ id: r.id, action: "ban_user", reason: "" })}
                        data-testid={`ban_user-${r.id}`}
                      >
                        {t("action.ban_user")}
                      </button>
                    ) : null}
                  </div>
                )
              ) : null}
            </li>
          );
        })}
      </ul>
    </>
  );
}
