"use client";

import { useState } from "react";
import type { ReportReason } from "@bsn/core";
import { useTranslation } from "@bsn/i18n";

/** "Report" link that opens a reason list; resolves through `onReport` and then shows the outcome. */
export function ReportButton({
  reasons,
  onReport,
  testId,
}: {
  reasons: readonly ReportReason[];
  onReport: (reason: ReportReason) => Promise<boolean>;
  testId: string;
}) {
  const { t } = useTranslation("feed");
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button
        type="button"
        className="min-h-touch min-w-touch px-2 font-semibold text-primary"
        onClick={() => setOpen(true)}
        data-testid={testId}
      >
        {t("report")}
      </button>
    );
  }
  return (
    <ReportPicker
      reasons={reasons}
      onReport={onReport}
      testId={testId}
      onCancel={() => setOpen(false)}
    />
  );
}

/** Reason list for a report (opened from a "Report" link or a "⋯" menu item); shows the outcome once sent. */
export function ReportPicker({
  reasons,
  onReport,
  testId,
  onCancel,
  autoFocus = false,
}: {
  reasons: readonly ReportReason[];
  onReport: (reason: ReportReason) => Promise<boolean>;
  testId: string;
  onCancel: () => void;
  /** Focus the reason list on open (when the opener, e.g. a menu item, goes away). */
  autoFocus?: boolean;
}) {
  const { t } = useTranslation("feed");
  const { t: tSafety } = useTranslation("safety");
  const [state, setState] = useState<"idle" | "sent" | "failed">("idle");

  if (state === "sent") {
    return (
      <span role="status" className="text-label text-muted" data-testid={`${testId}-sent`}>
        {t("reportSent")}
      </span>
    );
  }
  return (
    <span className="flex flex-wrap items-center gap-2">
      <select
        aria-label={t("reportReason")}
        defaultValue=""
        autoFocus={autoFocus}
        data-testid={`${testId}-reason`}
        className="min-h-touch rounded-md border border-control bg-background px-2 text-label"
        onChange={async (e) => {
          const reason = e.target.value as ReportReason;
          if (!reason) return;
          setState((await onReport(reason)) ? "sent" : "failed");
        }}
      >
        <option value="" disabled>
          {t("reportReason")}
        </option>
        {reasons.map((r) => (
          <option key={r} value={r}>
            {tSafety(`reason.${r}` as "reason.spam")}
          </option>
        ))}
      </select>
      <button
        type="button"
        className="min-h-touch min-w-touch px-2 text-label font-semibold text-primary"
        onClick={onCancel}
      >
        {t("cancel")}
      </button>
      {state === "failed" ? (
        <span role="alert" className="text-label text-danger">
          {t("reportFailed")}
        </span>
      ) : null}
    </span>
  );
}
