"use client";

import { useState } from "react";
import { Button } from "@bsn/ui/web";
import { reviewSubmission, type CourtSubmissionRow } from "@bsn/core";
import { useTranslation } from "@bsn/i18n";
import { getBrowserClient } from "../../lib/supabase/browser";

export function SubmissionQueue({ initial }: { initial: CourtSubmissionRow[] }) {
  const { t } = useTranslation("courts");
  const [items, setItems] = useState(initial);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState(false);

  async function decide(s: CourtSubmissionRow, approve: boolean) {
    setBusy(s.id);
    setError(false);
    if (await reviewSubmission(getBrowserClient(), s.id, approve)) {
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
              {s.lat !== null ? `${s.lat}, ${s.lng}` : t("submissionNoCoords")}
              {s.phone ? ` · ${s.phone}` : ""}
            </p>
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
                onPress={() => void decide(s, false)}
                testID="reject-submission"
              >
                {t("reject")}
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
