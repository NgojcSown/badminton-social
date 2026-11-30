"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  HOLD_MINUTES,
  MAX_BOOKING_SLOTS,
  MockPaymentProvider,
  paymentAmount,
  startOnlinePayment,
  bookingErrorKey,
  cancelBooking,
  confirmBooking,
  extendSelection,
  fetchAvailability,
  holdBooking,
  selectionRange,
  vnDay,
  type CourtSlot,
  type PaymentMethod,
  type PaymentType,
  type SlotRef,
} from "@bsn/core";
import { Button, Heading, Text } from "@bsn/ui/web";
import { useTranslation } from "@bsn/i18n";
import { getBrowserClient } from "../../lib/supabase/browser";
import { GlassSurface } from "../ui/GlassSurface";
import { QrCard } from "./QrCard";
import { cardClass, formatVnd, hhmm, mmss, rangeLabel, type T } from "./format";
import { fieldClass } from "../ui/SelectField";

const slotStyle: Record<string, string> = {
  free: "border-control bg-card text-foreground",
  selected: "border-primary bg-primary text-primary-foreground",
  taken: "border-border bg-secondary text-muted line-through",
  blocked: "border-border bg-secondary text-muted line-through",
  mine: "border-primary bg-card text-foreground",
  past: "border-border bg-card text-muted",
  unavailable: "border-border bg-card text-muted opacity-60",
};

// State is icon + text, never colour alone. Past slots are struck-through text only.
const ICON_PATH: Record<string, string> = {
  free: "M5 13l4 4L19 7",
  selected: "M5 13l4 4L19 7",
  mine: "M5 13l4 4L19 7",
  taken: "M6 6l12 12M18 6L6 18",
  blocked: "M6 6l12 12M18 6L6 18",
  unavailable: "M6 12h12",
};

function StateIcon({ state }: { state: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="14"
      height="14"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={ICON_PATH[state] ?? ICON_PATH.unavailable} />
    </svg>
  );
}

/** Seven days from `from` (YYYY-MM-DD, Vietnam day) for the date strip. */
function weekFrom(from: string, lang: string): { iso: string; weekday: string; date: number }[] {
  const base = new Date(`${from}T00:00:00Z`);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(base.getTime() + i * 86_400_000);
    return {
      iso: d.toISOString().slice(0, 10),
      weekday: d.toLocaleDateString(lang === "vi" ? "vi-VN" : "en-GB", {
        weekday: "short",
        timeZone: "UTC",
      }),
      date: d.getUTCDate(),
    };
  });
}

interface Hold {
  id: string;
  expiresAt: number;
  range: { unit_id: string; start: string; end: string };
  total: number;
}

export function BookingPanel({ courtId, signedIn }: { courtId: string; signedIn: boolean }) {
  const { t, i18n } = useTranslation("booking");
  const tt = t as unknown as T;
  const client = getBrowserClient();
  const [day, setDay] = useState(() => vnDay());
  const [slots, setSlots] = useState<CourtSlot[] | null>(null);
  const [sel, setSel] = useState<SlotRef[]>([]);
  const [hold, setHold] = useState<Hold | null>(null);
  const [method, setMethod] = useState<PaymentMethod | "online">("cash");
  const [payType, setPayType] = useState<PaymentType>("deposit");
  const [redirecting, setRedirecting] = useState(false);
  const [done, setDone] = useState<{ id: string; method: PaymentMethod } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const load = useCallback(async () => {
    setSlots(await fetchAvailability(client, courtId, day));
  }, [client, courtId, day]);
  useEffect(() => {
    void load();
  }, [load]);
  useEffect(() => {
    if (!hold) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [hold]);

  const units = useMemo(() => {
    const map = new Map<string, { name: string; slots: CourtSlot[] }>();
    for (const s of slots ?? []) {
      const u = map.get(s.unit_id) ?? { name: s.unit_name, slots: [] };
      u.slots.push(s);
      map.set(s.unit_id, u);
    }
    return [...map.entries()];
  }, [slots]);

  const priceOf = (ref: SlotRef) =>
    slots?.find((s) => s.unit_id === ref.unit_id && s.slot_start === ref.start)?.price_vnd ?? 0;
  const total = sel.reduce((a, r) => a + priceOf(r), 0);
  const range = selectionRange(sel);
  const unitName = range ? units.find(([id]) => id === range.unit_id)?.[1].name : "";
  const holdLeft = hold ? hold.expiresAt - now : 0;

  // An expired hold is gone on the server; drop it locally and refresh the grid.
  useEffect(() => {
    if (hold && holdLeft <= 0) {
      setHold(null);
      setSel([]);
      setError(tt("holdExpired"));
      void load();
    }
  }, [hold, holdLeft, load, tt]);

  async function startHold() {
    if (!range) return;
    setError(null);
    const res = await holdBooking(client, range.unit_id, range.start, range.end);
    if (!res.ok) {
      setError(tt(bookingErrorKey(res.error)));
      setSel([]);
      await load();
      return;
    }
    setNow(Date.now());
    setHold({ id: res.value, expiresAt: Date.now() + HOLD_MINUTES * 60_000, range, total });
    await load();
  }

  async function confirm() {
    if (!hold) return;
    setError(null);
    if (method === "online") {
      // Sandbox payment: the booking stays held until the signed webhook confirms it.
      const started = await startOnlinePayment(client, new MockPaymentProvider(), {
        bookingId: hold.id,
        type: payType,
        checkoutBaseUrl: window.location.origin,
      });
      if (!started.ok) {
        setError(tt(bookingErrorKey(started.error)));
        if (started.error === "hold_expired" || started.error === "invalid_state") {
          setHold(null);
          setSel([]);
          await load();
        }
        return;
      }
      setRedirecting(true);
      window.location.assign(started.value.checkoutUrl);
      return;
    }
    const res = await confirmBooking(client, hold.id, method);
    if (!res.ok) {
      setError(tt(bookingErrorKey(res.error)));
      if (res.error === "hold_expired" || res.error === "invalid_state") {
        setHold(null);
        setSel([]);
        await load();
      }
      return;
    }
    setDone({ id: hold.id, method });
    setHold(null);
    setSel([]);
    await load();
  }

  async function release() {
    if (!hold) return;
    await cancelBooking(client, hold.id);
    setHold(null);
    setSel([]);
    await load();
  }

  return (
    <section
      aria-labelledby="booking-heading"
      className="flex flex-col gap-3"
      data-testid="booking-panel"
      // Hides the court page's sticky "book" bar: the summary below takes its place.
      data-booking-active={range || hold ? "" : undefined}
    >
      <Heading level={2}>
        <span id="booking-heading">{t("panelTitle")}</span>
      </Heading>
      <label className="flex flex-col gap-1 text-body font-medium">
        {t("pickDate")}
        <input
          type="date"
          value={day}
          min={vnDay()}
          disabled={hold !== null}
          onChange={(e) => {
            if (e.target.value) {
              setDay(e.target.value);
              setSel([]);
              setDone(null);
            }
          }}
          className={`${fieldClass} self-start`}
          data-testid="booking-date"
        />
      </label>
      {/* Narrow screens: fade the right edge so the clipped chip reads as "scroll for more". */}
      <ul
        className="flex gap-2 overflow-x-auto pr-6 [mask-image:linear-gradient(to_right,black_80%,transparent)] sm:pr-0 sm:[mask-image:none]"
        data-testid="date-strip"
      >
        {weekFrom(vnDay(), i18n.language).map((d) => (
          <li key={d.iso}>
            <button
              type="button"
              disabled={hold !== null}
              aria-pressed={day === d.iso}
              onClick={() => {
                setDay(d.iso);
                setSel([]);
                setDone(null);
              }}
              className={`flex min-h-touch min-w-touch flex-col items-center justify-center rounded-card border px-3 text-label ${day === d.iso ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground"}`}
            >
              <span className="whitespace-nowrap">{d.weekday}</span>
              <span className="text-body font-semibold">{d.date}</span>
            </button>
          </li>
        ))}
      </ul>

      {slots && slots.length === 0 ? <p className="text-body text-muted">{t("closed")}</p> : null}

      {units.length > 0 ? (
        <div
          className="flex flex-col gap-3"
          role="group"
          aria-label={t("gridLabel")}
          data-testid="availability-grid"
        >
          {units.map(([id, u]) => (
            <div key={id} className="flex flex-col gap-1">
              <p className="text-body font-semibold">{u.name}</p>
              <ul className="grid grid-cols-4 gap-2 sm:flex sm:flex-wrap">
                {u.slots.map((s) => {
                  const picked = sel.some((r) => r.unit_id === id && r.start === s.slot_start);
                  const state = picked ? "selected" : s.state;
                  const free = s.state === "free" && hold === null;
                  return (
                    <li key={s.slot_start}>
                      <button
                        type="button"
                        disabled={!free}
                        aria-pressed={picked}
                        data-state={state}
                        data-testid="slot"
                        data-slot={`${u.name}|${hhmm(s.slot_start)}`}
                        onClick={() =>
                          setSel((cur) =>
                            extendSelection(cur, {
                              unit_id: id,
                              start: s.slot_start,
                              end: s.slot_end,
                            }),
                          )
                        }
                        className={`flex min-h-14 w-full min-w-16 flex-col items-center justify-center rounded-input border px-1 py-1 text-center text-label ${slotStyle[state]}`}
                      >
                        <span className="font-semibold">{hhmm(s.slot_start)}</span>
                        <span>
                          {s.price_vnd !== null ? `${Math.round(s.price_vnd / 1000)}k` : "–"}
                        </span>
                        <span
                          data-slot-state
                          className={`flex items-center gap-0.5 whitespace-nowrap text-label ${state === "past" ? "line-through" : ""}`}
                        >
                          {state === "past" ? null : <StateIcon state={state} />}
                          {tt(`legend.${state}`)}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
          <ul className="flex flex-wrap gap-3 text-label text-muted" aria-hidden="true">
            {(["free", "taken", "blocked", "mine"] as const).map((k) => (
              <li key={k} className="flex items-center gap-1">
                <span
                  className={`inline-flex h-4 w-4 items-center justify-center rounded-sm border ${slotStyle[k]}`}
                >
                  <StateIcon state={k} />
                </span>
                {tt(`legend.${k}`)}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="text-body text-danger" data-testid="booking-error">
          {error}
        </p>
      ) : null}

      {!hold && range ? (
        <GlassSurface
          level="strong"
          className="sticky bottom-3 z-10 flex flex-col gap-2 rounded-panel p-4"
          data-testid="booking-summary"
        >
          <Text>
            {tt("summary", { unit: unitName, from: hhmm(range.start), to: hhmm(range.end) })}
          </Text>
          <p className="text-heading font-semibold" data-testid="booking-total">
            {tt("total", { amount: formatVnd(total) })}
          </p>
          {signedIn ? (
            <Button testID="hold-slot" onPress={startHold}>
              {tt("holdButton", { minutes: HOLD_MINUTES })}
            </Button>
          ) : (
            <Link href="/sign-in" className="text-body font-semibold text-primary">
              {t("signInToBook")}
            </Link>
          )}
        </GlassSurface>
      ) : null}
      {!hold && !range && !done ? (
        <p className="text-caption text-muted">{tt("selectHint", { max: MAX_BOOKING_SLOTS })}</p>
      ) : null}

      {hold ? (
        <div className={cardClass} data-testid="booking-hold">
          <p role="timer" className="text-body font-semibold">
            {tt("holding", { time: mmss(holdLeft) })}
          </p>
          <Text>
            {rangeLabel(hold.range.start, hold.range.end, i18n.language)} · {formatVnd(hold.total)}
          </Text>
          <fieldset className="flex flex-col gap-2">
            <legend className="text-body font-medium">{t("chooseMethod")}</legend>
            {(["cash", "vietqr", "online"] as const).map((m) => (
              <label key={m} className="flex min-h-touch items-center gap-2 text-body">
                <input
                  type="radio"
                  name="pay"
                  value={m}
                  checked={method === m}
                  onChange={() => setMethod(m)}
                  data-testid={`pay-${m}`}
                />
                {m === "cash" ? t("payAtCourt") : m === "vietqr" ? t("vietqr") : t("payOnline")}
              </label>
            ))}
          </fieldset>
          {method === "online" ? (
            <fieldset className="flex flex-col gap-2" data-testid="pay-online-options">
              <legend className="text-caption text-muted">{t("payOnlineHint")}</legend>
              {(["deposit", "full"] as const).map((k) => (
                <label key={k} className="flex min-h-touch items-center gap-2 text-body">
                  <input
                    type="radio"
                    name="pay-type"
                    value={k}
                    checked={payType === k}
                    onChange={() => setPayType(k)}
                    data-testid={`pay-type-${k}`}
                  />
                  {tt(k === "deposit" ? "payDeposit" : "payFull", {
                    amount: formatVnd(paymentAmount(hold.total, k)),
                  })}
                </label>
              ))}
            </fieldset>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Button testID="confirm-booking" onPress={confirm} disabled={redirecting}>
              {redirecting ? t("payRedirect") : method === "online" ? t("payStart") : t("confirm")}
            </Button>
            <Button variant="secondary" testID="release-hold" onPress={release}>
              {t("release")}
            </Button>
          </div>
        </div>
      ) : null}

      {done ? (
        <div className={cardClass} data-testid="booking-done">
          <p role="status" className="text-heading font-semibold">
            {t("confirmed")}
          </p>
          {done.method === "vietqr" ? <QrCard bookingId={done.id} paymentStatus="unpaid" /> : null}
          <Link href="/bookings" className="text-body font-semibold text-primary">
            {t("viewMine")}
          </Link>
        </div>
      ) : null}
    </section>
  );
}
