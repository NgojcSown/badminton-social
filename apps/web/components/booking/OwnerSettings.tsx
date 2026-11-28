"use client";

import { useState } from "react";
import {
  bookingErrorKey,
  DOW_LABELS,
  ownerSetPaymentAccount,
  ownerUpdateVenue,
  SLOT_MINUTES_OPTIONS,
} from "@bsn/core";
import { Button } from "@bsn/ui/web";
import { useTranslation } from "@bsn/i18n";
import { getBrowserClient } from "../../lib/supabase/browser";
import { cardClass, selectClass, type T } from "./format";
import type { OwnerData } from "./OwnerVenue";

export function OwnerSettings({ data, reload }: { data: OwnerData; reload: () => Promise<void> }) {
  const { t } = useTranslation("booking");
  const { t: tc } = useTranslation("courts");
  const tt = t as unknown as T;
  const client = getBrowserClient();
  const v = data.venue;
  const [enabled, setEnabled] = useState(v.booking_enabled);
  const [slot, setSlot] = useState(v.slot_minutes);
  const [cutoff, setCutoff] = useState(v.cancel_cutoff_hours);
  const [hours, setHours] = useState<Record<string, { open: string; close: string } | null>>(() =>
    Object.fromEntries(DOW_LABELS.map((d) => [d, v.opening_hours[d] ?? null])),
  );
  const [bin, setBin] = useState(data.account?.bank_bin ?? "");
  const [acc, setAcc] = useState(data.account?.account_no ?? "");
  const [accName, setAccName] = useState(data.account?.account_name ?? "");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function save() {
    const open = Object.fromEntries(Object.entries(hours).filter(([, h]) => h !== null)) as Record<
      string,
      { open: string; close: string }
    >;
    const res = await ownerUpdateVenue(client, {
      courtId: v.id,
      bookingEnabled: enabled,
      slotMinutes: slot,
      cutoffHours: cutoff,
      openingHours: open,
    });
    if (!res.ok) return setMsg({ ok: false, text: tt(bookingErrorKey(res.error)) });
    if (bin || acc || accName) {
      const a = await ownerSetPaymentAccount(client, v.id, bin, acc, accName);
      if (!a.ok) return setMsg({ ok: false, text: tt(bookingErrorKey(a.error)) });
    }
    setMsg({ ok: true, text: tt("owner.saved") });
    await reload();
  }

  return (
    <div className="flex flex-col gap-3" data-testid="owner-settings">
      <h2 className="text-heading font-semibold">{t("owner.settings")}</h2>
      <label className="flex min-h-touch items-center gap-2 text-body">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(e) => setEnabled(e.target.checked)}
          data-testid="booking-enabled"
        />
        {t("owner.bookingEnabled")}
      </label>
      <label className="flex flex-col gap-1 text-body">
        {t("owner.slotMinutes")}
        <select
          value={slot}
          onChange={(e) => setSlot(Number(e.target.value))}
          className={`${selectClass} self-start`}
        >
          {SLOT_MINUTES_OPTIONS.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-body">
        {t("owner.cutoffHours")}
        <input
          type="number"
          min={0}
          max={72}
          value={cutoff}
          onChange={(e) => setCutoff(Number(e.target.value))}
          className={`${selectClass} self-start`}
          data-testid="cutoff-hours"
        />
      </label>
      <fieldset className={cardClass}>
        <legend className="text-body font-medium">{t("owner.hours")}</legend>
        {DOW_LABELS.map((d) => {
          const h = hours[d];
          return (
            <div key={d} className="flex flex-wrap items-center gap-2">
              <span className="w-20 text-body">{(tc as unknown as T)(`day.${d}`)}</span>
              <label className="flex items-center gap-1 text-body">
                <input
                  type="checkbox"
                  checked={h === null}
                  onChange={(e) =>
                    setHours((cur) => ({
                      ...cur,
                      [d]: e.target.checked ? null : { open: "06:00", close: "22:00" },
                    }))
                  }
                />
                {t("owner.closedDay")}
              </label>
              {h ? (
                <>
                  <input
                    type="time"
                    aria-label={t("owner.open")}
                    value={h.open}
                    onChange={(e) =>
                      setHours((cur) => ({ ...cur, [d]: { ...h, open: e.target.value } }))
                    }
                    className={selectClass}
                  />
                  <input
                    type="time"
                    aria-label={t("owner.close")}
                    value={h.close}
                    onChange={(e) =>
                      setHours((cur) => ({ ...cur, [d]: { ...h, close: e.target.value } }))
                    }
                    className={selectClass}
                  />
                </>
              ) : null}
            </div>
          );
        })}
      </fieldset>
      <fieldset className={cardClass}>
        <legend className="text-body font-medium">{t("owner.account")}</legend>
        <p className="text-caption text-muted">{t("owner.sampleNote")}</p>
        <label className="flex flex-col gap-1 text-body">
          {t("owner.bankBin")}
          <input
            value={bin}
            inputMode="numeric"
            maxLength={6}
            onChange={(e) => setBin(e.target.value)}
            className={selectClass}
          />
        </label>
        <label className="flex flex-col gap-1 text-body">
          {t("owner.accountNo")}
          <input
            value={acc}
            inputMode="numeric"
            maxLength={19}
            onChange={(e) => setAcc(e.target.value)}
            className={selectClass}
          />
        </label>
        <label className="flex flex-col gap-1 text-body">
          {t("owner.accountName")}
          <input
            value={accName}
            maxLength={50}
            onChange={(e) => setAccName(e.target.value)}
            className={selectClass}
          />
        </label>
      </fieldset>
      <Button testID="save-settings" onPress={save}>
        {t("owner.save")}
      </Button>
      {msg ? (
        <p
          role={msg.ok ? "status" : "alert"}
          className={`text-body ${msg.ok ? "font-semibold" : "text-danger"}`}
          data-testid="settings-message"
        >
          {msg.text}
        </p>
      ) : null}
    </div>
  );
}
