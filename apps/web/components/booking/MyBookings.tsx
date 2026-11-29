"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { bookingErrorKey, cancelBooking, listMyBookings, type MyBooking } from "@bsn/core";
import { Button, EmptyState, Heading, Screen } from "@bsn/ui/web";
import { useTranslation } from "@bsn/i18n";
import { getBrowserClient } from "../../lib/supabase/browser";
import { QrCard } from "./QrCard";
import { cardClass, formatVnd, rangeLabel, type T } from "./format";

export function MyBookings({ paymentResult }: { paymentResult?: string }) {
  const { t, i18n } = useTranslation("booking");
  const tt = t as unknown as T;
  const client = getBrowserClient();
  const [rows, setRows] = useState<MyBooking[] | null>(null);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const load = useCallback(async () => setRows(await listMyBookings(client)), [client]);
  useEffect(() => {
    void load();
  }, [load]);

  async function cancel(id: string) {
    const res = await cancelBooking(client, id);
    setMsg(
      res.ok
        ? { kind: "ok", text: tt("cancelled") }
        : { kind: "error", text: tt(bookingErrorKey(res.error)) },
    );
    await load();
  }

  const nowMs = Date.now();
  const upcoming = (rows ?? []).filter(
    (b) => new Date(b.ends_at).getTime() >= nowMs && b.status !== "cancelled",
  );
  const rest = (rows ?? []).filter((b) => !upcoming.includes(b));
  const card = (b: MyBooking) => (
    <li key={b.id} className={cardClass} data-testid="booking-card" data-status={b.status}>
      <Link href={`/courts/${b.court_id}`} className="text-h3 font-bold text-primary">
        {b.court_name} · {b.unit_name}
      </Link>
      <p className="text-body">{rangeLabel(b.starts_at, b.ends_at, i18n.language)}</p>
      <p className="text-body">
        <span data-testid="booking-status">{tt(`status.${b.status}`)}</span> ·{" "}
        {formatVnd(b.price_vnd)}
        {b.payment_method
          ? ` · ${tt(`payment.${b.payment_method}`)} (${tt(`payment.${b.payment_status}`)})`
          : ""}
      </p>
      {b.status === "confirmed" && b.payment_method === "vietqr" && b.payment_status !== "paid" ? (
        <QrCard bookingId={b.id} paymentStatus={b.payment_status} onChanged={load} />
      ) : null}
      {b.status === "confirmed" || b.status === "held" ? (
        <>
          <p className="text-caption text-muted">
            {tt("cancelRule", { hours: b.cancel_cutoff_hours })}
          </p>
          <Button variant="secondary" testID="cancel-booking" onPress={() => cancel(b.id)}>
            {t("cancel")}
          </Button>
        </>
      ) : null}
    </li>
  );

  return (
    <Screen>
      <Heading level={1}>{t("myBookings")}</Heading>
      {paymentResult ? (
        <p
          role="status"
          className="rounded-card border border-border bg-card p-4 shadow-e1 text-body font-semibold"
          data-testid="payment-result"
        >
          {tt(`pay.result${paymentResult[0]!.toUpperCase()}${paymentResult.slice(1)}`)}
        </p>
      ) : null}
      {msg ? (
        <p
          role={msg.kind === "error" ? "alert" : "status"}
          className={`text-body ${msg.kind === "error" ? "text-danger" : "font-semibold"}`}
          data-testid="booking-message"
        >
          {msg.text}
        </p>
      ) : null}
      {rows && rows.length === 0 ? (
        <>
          <EmptyState title={t("myEmpty")} />
          <Link href="/courts" className="text-body font-semibold text-primary">
            {t("findCourt")}
          </Link>
        </>
      ) : null}
      {upcoming.length > 0 ? (
        <section aria-label={t("upcoming")} className="flex flex-col gap-2">
          <h2 className="text-heading font-semibold">{t("upcoming")}</h2>
          <ul className="flex flex-col gap-2" data-testid="upcoming-bookings">
            {upcoming.map(card)}
          </ul>
        </section>
      ) : null}
      {rest.length > 0 ? (
        <section aria-label={t("past")} className="flex flex-col gap-2">
          <h2 className="text-heading font-semibold">{t("past")}</h2>
          <ul className="flex flex-col gap-2">{rest.map(card)}</ul>
        </section>
      ) : null}
    </Screen>
  );
}
