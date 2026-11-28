"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@bsn/ui/web";
import { setCourtStatus, type CourtRow } from "@bsn/core";
import { useTranslation } from "@bsn/i18n";
import { getBrowserClient } from "../../lib/supabase/browser";

export function AdminCourtList({ initial }: { initial: CourtRow[] }) {
  const { t } = useTranslation("courts");
  const [courts, setCourts] = useState(initial);
  const [busy, setBusy] = useState<string | null>(null);

  async function toggle(court: CourtRow) {
    const next = court.status === "published" ? "draft" : "published";
    setBusy(court.id);
    if (await setCourtStatus(getBrowserClient(), court.id, next)) {
      setCourts((prev) => prev.map((c) => (c.id === court.id ? { ...c, status: next } : c)));
    }
    setBusy(null);
  }

  return (
    <ul className="flex flex-col gap-2" data-testid="admin-court-list">
      {courts.map((c) => (
        <li
          key={c.id}
          className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3"
          data-testid="admin-court-item"
        >
          <div>
            <p className="text-body font-semibold">{c.name}</p>
            <p className="text-caption text-muted">
              {c.address} · {t(c.status === "published" ? "status.published" : "status.draft")}
              {c.is_sample ? ` · ${t("sample")}` : ""}
            </p>
          </div>
          <div className="flex gap-2">
            <Link
              href={`/admin/courts/${c.id}`}
              className="inline-flex min-h-touch items-center rounded-md px-3 text-body font-semibold text-primary"
            >
              {t("edit")}
            </Link>
            <Button
              variant="secondary"
              loading={busy === c.id}
              loadingLabel={t(c.status === "published" ? "unpublish" : "publish")}
              onPress={() => void toggle(c)}
              testID={`toggle-${c.id}`}
            >
              {t(c.status === "published" ? "unpublish" : "publish")}
            </Button>
          </div>
        </li>
      ))}
    </ul>
  );
}
