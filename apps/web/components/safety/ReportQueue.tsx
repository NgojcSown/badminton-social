"use client";

import { useState } from "react";
import { Button, EmptyState } from "@bsn/ui/web";
import { moderate, type ModerationAction, type ReportRow } from "@bsn/core";
import { useTranslation } from "@bsn/i18n";
import { getBrowserClient } from "../../lib/supabase/browser";

export function ReportQueue({ initial }: { initial: ReportRow[] }) {
  const { t } = useTranslation("safety");
  const [reports, setReports] = useState(initial);
  const [busy, setBusy] = useState<string | null>(null);

  async function act(report: ReportRow, action: ModerationAction) {
    setBusy(report.id);
    if (await moderate(getBrowserClient(), action, report.id)) {
      setReports((prev) => prev.filter((r) => r.id !== report.id));
    }
    setBusy(null);
  }

  if (reports.length === 0) return <EmptyState title={t("adminEmpty")} />;

  return (
    <ul className="flex flex-col gap-3" data-testid="report-queue">
      {reports.map((r) => {
        const isContent = r.target_type !== "user" && r.target_type !== "conversation";
        const actions: ModerationAction[] = [
          "dismiss",
          ...(isContent ? (["hide_content", "remove_content"] as const) : []),
          "warn_user",
          "ban_user",
        ];
        return (
          <li key={r.id} className="rounded-md border border-border p-3" data-testid="report-item">
            <p className="text-body font-semibold">
              {t(`target.${r.target_type}` as "target.user")} ·{" "}
              {t(`reason.${r.reason}` as "reason.spam")}
            </p>
            {r.details ? <p className="text-body text-muted">{r.details}</p> : null}
            <div className="mt-2 flex flex-wrap gap-2">
              {actions.map((a) => (
                <Button
                  key={a}
                  variant={a === "dismiss" ? "ghost" : "secondary"}
                  loading={busy === r.id}
                  loadingLabel={t(`action.${a}` as "action.dismiss")}
                  onPress={() => void act(r, a)}
                  testID={`${a}-${r.id}`}
                >
                  {t(`action.${a}` as "action.dismiss")}
                </Button>
              ))}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
