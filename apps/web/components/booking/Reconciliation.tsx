"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  bookingErrorKey,
  fetchReconciliation,
  ownerRefundPayment,
  reconciliationCsv,
  reconciliationTotals,
  vnDay,
  type ReconciliationRow,
  type ReconciliationSummaryRow,
} from "@bsn/core";
import { Button } from "@bsn/ui/web";
import { useTranslation } from "@bsn/i18n";
import { getBrowserClient } from "../../lib/supabase/browser";
import { cardClass, formatVnd, type T } from "./format";
import { fieldClass } from "../ui/SelectField";

const DAY_MS = 86_400_000;
/** Local (UTC+7) start of a `YYYY-MM-DD` day as an ISO instant. */
const dayStart = (day: string) => new Date(`${day}T00:00:00+07:00`).toISOString();

/** Payments by date and venue with totals and CSV export (owner: a venue or all their venues; admin: everything). */
export function Reconciliation({ courtId }: { courtId: string | null }) {
  const { t, i18n } = useTranslation("booking");
  const tt = t as unknown as T;
  const client = getBrowserClient();
  const [from, setFrom] = useState(() => vnDay(new Date(Date.now() - 30 * DAY_MS)));
  const [to, setTo] = useState(() => vnDay());
  const [rows, setRows] = useState<ReconciliationRow[] | null>(null);
  const [summary, setSummary] = useState<ReconciliationSummaryRow[]>([]);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const load = useCallback(async () => {
    if (!from || !to || from > to) return;
    // `to` is inclusive: query up to the start of the next day.
    const end = new Date(new Date(dayStart(to)).getTime() + DAY_MS).toISOString();
    const res = await fetchReconciliation(client, { courtId, from: dayStart(from), to: end });
    setRows(res.rows);
    setSummary(res.summary);
  }, [client, courtId, from, to]);
  useEffect(() => {
    void load();
  }, [load]);

  const totals = useMemo(() => reconciliationTotals(rows ?? []), [rows]);
  const date = (iso: string) =>
    new Intl.DateTimeFormat(i18n.language === "vi" ? "vi-VN" : "en-GB", {
      timeZone: "Asia/Ho_Chi_Minh",
      dateStyle: "short",
      timeStyle: "short",
    }).format(new Date(iso));

  function exportCsv() {
    const blob = new Blob([reconciliationCsv(rows ?? [])], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `payments-${from}_${to}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function refund(id: string) {
    const res = await ownerRefundPayment(client, id);
    setMsg(
      res.ok
        ? { kind: "ok", text: t("recon.refundDone") }
        : { kind: "error", text: tt(bookingErrorKey(res.error)) },
    );
    await load();
  }

  const th = "px-2 py-1 text-left text-caption font-semibold text-muted";
  const td = "px-2 py-1 text-body align-top";
  return (
    <section
      aria-label={t("recon.title")}
      className="flex flex-col gap-3"
      data-testid="reconciliation"
    >
      <h2 className="text-heading font-semibold">{t("recon.title")}</h2>
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-body font-medium">
          {t("recon.from")}
          <input
            type="date"
            value={from}
            max={to}
            onChange={(e) => setFrom(e.target.value)}
            className={fieldClass}
            data-testid="recon-from"
          />
        </label>
        <label className="flex flex-col gap-1 text-body font-medium">
          {t("recon.to")}
          <input
            type="date"
            value={to}
            min={from}
            onChange={(e) => setTo(e.target.value)}
            className={fieldClass}
            data-testid="recon-to"
          />
        </label>
        <Button
          variant="secondary"
          testID="recon-export"
          onPress={exportCsv}
          disabled={!rows || rows.length === 0}
        >
          {t("recon.export")}
        </Button>
      </div>

      {msg ? (
        <p
          role={msg.kind === "error" ? "alert" : "status"}
          className={`text-body ${msg.kind === "error" ? "text-danger" : "font-semibold"}`}
        >
          {msg.text}
        </p>
      ) : null}

      <dl className={`${cardClass} sm:flex-row sm:gap-8`} data-testid="recon-totals">
        <div>
          <dt className="text-caption text-muted">{t("recon.totalCount")}</dt>
          <dd className="text-heading font-semibold" data-testid="recon-count">
            {totals.count}
          </dd>
        </div>
        <div>
          <dt className="text-caption text-muted">{t("recon.totalRefunded")}</dt>
          <dd className="text-heading font-semibold" data-testid="recon-refunded">
            {formatVnd(totals.refunded)}
          </dd>
        </div>
        <div>
          <dt className="text-caption text-muted">{t("recon.totalNet")}</dt>
          <dd className="text-heading font-semibold" data-testid="recon-net">
            {formatVnd(totals.net)}
          </dd>
        </div>
      </dl>

      {summary.length > 0 ? (
        <div className="overflow-x-auto">
          <table
            className="w-full min-w-[32rem]"
            aria-label={t("recon.summary")}
            data-testid="recon-summary"
          >
            <thead>
              <tr>
                <th className={th}>{t("recon.colVenue")}</th>
                <th className={th}>{t("recon.colStatus")}</th>
                <th className={th}>#</th>
                <th className={th}>{t("recon.colAmount")}</th>
                <th className={th}>{t("recon.colRefunded")}</th>
                <th className={th}>{t("recon.colNet")}</th>
              </tr>
            </thead>
            <tbody>
              {summary.map((s) => (
                <tr key={`${s.court_id}-${s.status}`} className="border-t border-border">
                  <td className={td}>{s.court_name}</td>
                  <td className={td}>{tt(`recon.status_${s.status}`)}</td>
                  <td className={td}>{s.payments}</td>
                  <td className={td}>{formatVnd(Number(s.amount_vnd))}</td>
                  <td className={td}>{formatVnd(Number(s.refunded_vnd))}</td>
                  <td className={td}>{formatVnd(Number(s.net_vnd))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {rows && rows.length === 0 ? (
        <p className="text-body text-muted">{t("recon.empty")}</p>
      ) : null}
      {rows && rows.length > 0 ? (
        <div className="overflow-x-auto">
          <table
            className="w-full min-w-[48rem]"
            aria-label={t("recon.list")}
            data-testid="recon-rows"
          >
            <thead>
              <tr>
                <th className={th}>{t("recon.colDate")}</th>
                <th className={th}>{t("recon.colVenue")}</th>
                <th className={th}>{t("recon.colPlayer")}</th>
                <th className={th}>{t("recon.colType")}</th>
                <th className={th}>{t("recon.colStatus")}</th>
                <th className={th}>{t("recon.colAmount")}</th>
                <th className={th}>{t("recon.colNet")}</th>
                <th className={th} />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.payment_id}
                  className="border-t border-border"
                  data-testid="recon-row"
                  data-status={r.status}
                >
                  <td className={td}>{date(r.created_at)}</td>
                  <td className={td}>
                    {r.court_name} · {r.unit_name}
                  </td>
                  <td className={td}>{r.player_name}</td>
                  <td className={td}>{tt(`recon.type_${r.type}`)}</td>
                  <td className={td}>{tt(`recon.status_${r.status}`)}</td>
                  <td className={td}>{formatVnd(r.amount_vnd)}</td>
                  <td className={td}>{formatVnd(r.net_vnd)}</td>
                  <td className={td}>
                    {r.status === "succeeded" ? (
                      <Button
                        variant="secondary"
                        testID="recon-refund"
                        onPress={() => refund(r.payment_id)}
                      >
                        {t("recon.refund")}
                      </Button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  );
}
