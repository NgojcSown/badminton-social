"use client";

import { useCallback, useEffect, useState } from "react";
import {
  bookingErrorKey,
  listOwnerBookings,
  ownerBlockSlot,
  ownerCancelBooking,
  ownerConfirmPayment,
  ownerMarkBooking,
  vnDay,
  type OwnerBooking,
} from "@bsn/core";
import { Button } from "@bsn/ui/web";
import { useTranslation } from "@bsn/i18n";
import { getBrowserClient } from "../../lib/supabase/browser";
import { vnLocalToIso } from "../clubs/shared";
import { cardClass, formatVnd, hhmm, type T } from "./format";
import type { OwnerData } from "./OwnerVenue";
import { SelectField, fieldClass } from "../ui/SelectField";

export function OwnerCalendar({ data }: { data: OwnerData }) {
  const { t } = useTranslation("booking");
  const tt = t as unknown as T;
  const client = getBrowserClient();
  const [day, setDay] = useState(() => vnDay());
  const [rows, setRows] = useState<OwnerBooking[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [unit, setUnit] = useState(data.units[0]?.id ?? "");
  const [from, setFrom] = useState(`${vnDay()}T08:00`);
  const [to, setTo] = useState(`${vnDay()}T10:00`);
  const [note, setNote] = useState("");

  const load = useCallback(async () => {
    setRows(
      await listOwnerBookings(
        client,
        data.venue.id,
        `${day}T00:00:00+07:00`,
        `${day}T23:59:59+07:00`,
      ),
    );
  }, [client, data.venue.id, day]);
  useEffect(() => {
    void load();
  }, [load]);

  async function act(
    p: PromiseLike<{ ok: boolean; error?: Parameters<typeof bookingErrorKey>[0] }>,
  ) {
    const res = await p;
    setError(res.ok ? null : tt(bookingErrorKey(res.error ?? "unknown")));
    await load();
  }

  return (
    <div className="flex flex-col gap-3" data-testid="owner-calendar">
      <label className="flex flex-col gap-1 text-body font-medium">
        {t("owner.day")}
        <input
          type="date"
          value={day}
          onChange={(e) => e.target.value && setDay(e.target.value)}
          className={`${fieldClass} self-start`}
          data-testid="owner-day"
        />
      </label>
      {error ? (
        <p role="alert" className="text-body text-danger" data-testid="owner-error">
          {error}
        </p>
      ) : null}
      {rows && rows.length === 0 ? (
        <p className="text-body text-muted">{t("owner.calendarEmpty")}</p>
      ) : null}
      <ul className="flex flex-col gap-2">
        {(rows ?? []).map((b) => (
          <li key={b.id} className={cardClass} data-testid="owner-booking" data-status={b.status}>
            <p className="text-body font-semibold">
              {hhmm(b.starts_at)}–{hhmm(b.ends_at)} · {b.unit_name}
            </p>
            <p className="text-body">
              {b.status === "blocked"
                ? `${tt("status.blocked")}${b.note ? `: ${b.note}` : ""}`
                : `${tt("owner.player")}: ${b.display_name ?? "—"}`}
            </p>
            {b.status !== "blocked" ? (
              <p className="text-body text-muted">
                {tt(`status.${b.status}`)} · {formatVnd(b.price_vnd)}
                {b.payment_method
                  ? ` · ${tt(`payment.${b.payment_method}`)} (${tt(`payment.${b.payment_status}`)})`
                  : ""}
              </p>
            ) : null}
            <div className="flex flex-wrap gap-2">
              {b.status === "confirmed" && b.payment_status !== "paid" ? (
                <Button
                  testID="confirm-payment"
                  onPress={() => act(ownerConfirmPayment(client, b.id))}
                >
                  {t("owner.confirmPayment")}
                </Button>
              ) : null}
              {b.status === "confirmed" && new Date(b.starts_at) <= new Date() ? (
                <>
                  <Button
                    variant="secondary"
                    onPress={() => act(ownerMarkBooking(client, b.id, "completed"))}
                  >
                    {t("owner.markCompleted")}
                  </Button>
                  <Button
                    variant="secondary"
                    testID="mark-no-show"
                    onPress={() => act(ownerMarkBooking(client, b.id, "no_show"))}
                  >
                    {t("owner.markNoShow")}
                  </Button>
                </>
              ) : null}
              {b.status === "confirmed" || b.status === "held" || b.status === "blocked" ? (
                <Button
                  variant="secondary"
                  testID="owner-cancel"
                  onPress={() => act(ownerCancelBooking(client, b.id))}
                >
                  {b.status === "blocked" ? t("owner.unblock") : t("owner.cancelBooking")}
                </Button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>

      <form
        className={cardClass}
        data-testid="block-form"
        onSubmit={(e) => {
          e.preventDefault();
          void act(ownerBlockSlot(client, unit, vnLocalToIso(from), vnLocalToIso(to), note));
        }}
      >
        <h2 className="text-heading font-semibold">{t("owner.blockTitle")}</h2>
        <label className="flex flex-col gap-1 text-body">
          {t("owner.blockUnit")}
          <SelectField
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            data-testid="block-unit"
          >
            {data.units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </SelectField>
        </label>
        <label className="flex flex-col gap-1 text-body">
          {t("owner.blockFrom")}
          <input
            type="datetime-local"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className={fieldClass}
            data-testid="block-from"
          />
        </label>
        <label className="flex flex-col gap-1 text-body">
          {t("owner.blockTo")}
          <input
            type="datetime-local"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className={fieldClass}
            data-testid="block-to"
          />
        </label>
        <label className="flex flex-col gap-1 text-body">
          {t("owner.blockNote")}
          <input
            value={note}
            maxLength={200}
            onChange={(e) => setNote(e.target.value)}
            className={fieldClass}
          />
        </label>
        <Button
          testID="block-submit"
          onPress={() =>
            void act(ownerBlockSlot(client, unit, vnLocalToIso(from), vnLocalToIso(to), note))
          }
        >
          {t("owner.block")}
        </Button>
      </form>
    </div>
  );
}
