"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Button } from "@bsn/ui/web";
import { setCourtStatus, type CourtRow } from "@bsn/core";
import { useTranslation } from "@bsn/i18n";
import { getBrowserClient } from "../../lib/supabase/browser";
import { ConfirmDialog } from "../ui/ConfirmDialog";
import { SelectField, fieldClass } from "../ui/SelectField";

export const ADMIN_COURTS_PER_PAGE = 25;

interface Province {
  province_code: string;
  province_name_vi: string;
  province_name_en: string;
}

// max-w-full on the label too: a flex item is as wide as its content, so the field alone cannot
// shrink below w-64 (16rem = 512 px at 200 % text) and the page scrolls sideways at 320 px.
const filterLabel = "flex max-w-full flex-col gap-1 text-caption text-muted";

/** Case/diacritic-insensitive match so "ha noi" finds "Hà Nội Arena". */
const fold = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toLowerCase();

export function AdminCourtList({
  initial,
  regions = [],
}: {
  initial: CourtRow[];
  regions?: Province[];
}) {
  const { t, i18n } = useTranslation("courts");
  const { t: tm } = useTranslation("manage");
  const vi = i18n.language === "vi";
  const [courts, setCourts] = useState(initial);
  const [busy, setBusy] = useState<string | null>(null);
  const [unpublishing, setUnpublishing] = useState<CourtRow | null>(null);
  const [query, setQuery] = useState("");
  const [province, setProvince] = useState("");
  const [status, setStatus] = useState<"" | "published" | "draft">("");
  const [page, setPage] = useState(1);

  const provinces = useMemo(
    () => [...new Map(regions.map((r) => [r.province_code, r])).values()],
    [regions],
  );
  const filtered = useMemo(() => {
    const q = fold(query.trim());
    return courts.filter(
      (c) =>
        (!q || fold(c.name).includes(q)) &&
        (!province || c.province_code === province) &&
        (!status || c.status === status),
    );
  }, [courts, query, province, status]);
  const pages = Math.max(1, Math.ceil(filtered.length / ADMIN_COURTS_PER_PAGE));
  const current = Math.min(page, pages);
  const rows = filtered.slice(
    (current - 1) * ADMIN_COURTS_PER_PAGE,
    current * ADMIN_COURTS_PER_PAGE,
  );

  async function setStatusOf(court: CourtRow, next: "published" | "draft") {
    setBusy(court.id);
    if (await setCourtStatus(getBrowserClient(), court.id, next)) {
      setCourts((prev) => prev.map((c) => (c.id === court.id ? { ...c, status: next } : c)));
    }
    setBusy(null);
  }

  const filterChange =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      set(v);
      setPage(1);
    };

  return (
    <>
      <div className="flex flex-wrap items-end gap-2" role="search">
        <label className={filterLabel}>
          {tm("courts.search")}
          <input
            type="search"
            value={query}
            onChange={(e) => filterChange(setQuery)(e.target.value)}
            className={`${fieldClass} w-64 max-w-full`}
            data-testid="admin-court-search"
          />
        </label>
        <label className={filterLabel}>
          {tm("courts.province")}
          <SelectField
            value={province}
            onChange={(e) => filterChange(setProvince)(e.target.value)}
            data-testid="admin-court-province"
          >
            <option value="">{tm("courts.allProvinces")}</option>
            {provinces.map((p) => (
              <option key={p.province_code} value={p.province_code}>
                {vi ? p.province_name_vi : p.province_name_en}
              </option>
            ))}
          </SelectField>
        </label>
        <label className={filterLabel}>
          {tm("courts.status")}
          <SelectField
            value={status}
            onChange={(e) => filterChange(setStatus)(e.target.value as "" | "published" | "draft")}
            data-testid="admin-court-status"
          >
            <option value="">{tm("courts.allStatuses")}</option>
            <option value="published">{t("status.published")}</option>
            <option value="draft">{t("status.draft")}</option>
          </SelectField>
        </label>
        <p role="status" className="pb-3 text-caption text-muted" data-testid="admin-court-count">
          {tm("courts.results", { count: filtered.length })}
        </p>
      </div>

      {rows.length === 0 ? <p className="text-body text-muted">{tm("courts.none")}</p> : null}
      <ul className="flex flex-col gap-2" data-testid="admin-court-list">
        {rows.map((c) => (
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
                // -ml-3 keeps the text edge on the court name above when the actions wrap (W14).
                className="-ml-3 inline-flex min-h-touch items-center rounded-md px-3 text-body font-semibold text-primary"
              >
                {t("edit")}
              </Link>
              {c.status === "published" ? (
                <button
                  type="button"
                  disabled={busy === c.id}
                  onClick={() => setUnpublishing(c)}
                  data-testid={`toggle-${c.id}`}
                  className="inline-flex min-h-touch items-center justify-center rounded-md border border-danger px-4 text-body font-semibold text-danger focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger disabled:opacity-50"
                >
                  {t("unpublish")}
                </button>
              ) : (
                <Button
                  variant="secondary"
                  loading={busy === c.id}
                  loadingLabel={t("publish")}
                  onPress={() => void setStatusOf(c, "published")}
                  testID={`toggle-${c.id}`}
                >
                  {t("publish")}
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>

      {pages > 1 ? (
        <nav
          aria-label={tm("courts.pagination")}
          className="flex items-center justify-center gap-3"
          data-testid="admin-court-pages"
        >
          <Button variant="secondary" disabled={current <= 1} onPress={() => setPage(current - 1)}>
            {tm("courts.prev")}
          </Button>
          <span className="text-body">{tm("courts.page", { page: current, pages })}</span>
          <Button
            variant="secondary"
            disabled={current >= pages}
            onPress={() => setPage(current + 1)}
            testID="admin-court-next"
          >
            {tm("courts.next")}
          </Button>
        </nav>
      ) : null}

      <ConfirmDialog
        open={unpublishing !== null}
        title={tm("unpublish.title", { name: unpublishing?.name ?? "" })}
        description={tm("unpublish.description")}
        confirmLabel={tm("unpublish.confirm")}
        cancelLabel={tm("cancel")}
        onConfirm={() => {
          const court = unpublishing;
          setUnpublishing(null);
          if (court) void setStatusOf(court, "draft");
        }}
        onCancel={() => setUnpublishing(null)}
      />
    </>
  );
}
