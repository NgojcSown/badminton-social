"use client";

import { useMemo, useState } from "react";
import { Button } from "@bsn/ui/web";
import { reviewSubmission, type CourtRow, type CourtSubmissionRow } from "@bsn/core";
import { useTranslation } from "@bsn/i18n";
import { getBrowserClient } from "../../lib/supabase/browser";
import { ConfirmDialog } from "../ui/ConfirmDialog";
import { CourtMap } from "./CourtMap";

export function SubmissionQueue({ initial }: { initial: CourtSubmissionRow[] }) {
  const { t } = useTranslation("courts");
  const { t: tm } = useTranslation("manage");
  const [rejecting, setRejecting] = useState<CourtSubmissionRow | null>(null);
  const [items, setItems] = useState(initial);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState(false);

  async function decide(s: CourtSubmissionRow, approve: boolean, reason?: string) {
    setBusy(s.id);
    setError(false);
    if (await reviewSubmission(getBrowserClient(), s.id, approve, reason)) {
      setItems((all) => all.filter((x) => x.id !== s.id));
    } else {
      setError(true);
    }
    setBusy(null);
  }

  if (items.length === 0) return <p className="text-body text-muted">{t("submissionsEmpty")}</p>;
  return (
    <>
      {error ? (
        <p role="alert" className="text-body text-danger">
          {t("submissionFailed")}
        </p>
      ) : null}
      <ul className="flex flex-col gap-2" data-testid="submission-list">
        {items.map((s) => (
          <li
            key={s.id}
            className="flex flex-col gap-1 rounded-md border border-border p-3"
            data-testid="submission-item"
          >
            <p className="text-body font-semibold">{s.name}</p>
            <p className="text-body text-muted">{s.address}</p>
            <p className="text-caption text-muted">
              {s.lat === null ? t("submissionNoCoords") : null}
              {s.phone ? `${s.lat === null ? " · " : ""}${s.phone}` : ""}
            </p>
            {s.lat !== null && s.lng !== null ? (
              <div className="max-w-md" data-testid="submission-map">
                <SubmissionMap submission={s} />
              </div>
            ) : null}
            {s.notes ? <p className="text-body">{s.notes}</p> : null}
            <div className="flex gap-2">
              <Button
                disabled={s.lat === null}
                loading={busy === s.id}
                loadingLabel={t("approve")}
                onPress={() => void decide(s, true)}
                testID="approve-submission"
              >
                {t("approve")}
              </Button>
              <Button
                variant="secondary"
                disabled={busy === s.id}
                onPress={() => setRejecting(s)}
                testID="reject-submission"
              >
                {t("reject")}
              </Button>
            </div>
          </li>
        ))}
      </ul>
      <ConfirmDialog
        open={rejecting !== null}
        title={tm("rejectSubmission.title", { name: rejecting?.name ?? "" })}
        description={tm("rejectSubmission.description")}
        confirmLabel={tm("rejectSubmission.confirm")}
        cancelLabel={tm("cancel")}
        reason={{
          label: tm("rejectSubmission.reasonLabel"),
          hint: tm("rejectSubmission.reasonHint"),
          required: true,
          maxLength: 500,
        }}
        onConfirm={(reason) => {
          const s = rejecting;
          setRejecting(null);
          if (s) void decide(s, false, reason);
        }}
        onCancel={() => setRejecting(null)}
      />
    </>
  );
}

/** Small read-only map: reuses the court map with the suggested point as its only marker. */
function SubmissionMap({ submission: s }: { submission: CourtSubmissionRow }) {
  const point = useMemo(
    () => [{ id: s.id, name: s.name, lat: s.lat, lng: s.lng } as CourtRow],
    [s],
  );
  return (
    <div className="[&_[data-testid=court-map]]:h-48">
      <CourtMap courts={point} selectedId={null} onSelect={() => undefined} />
    </div>
  );
}
