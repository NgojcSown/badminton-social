"use client";

import { useState } from "react";
import { bookingErrorKey, DOW_LABELS, ownerSetPriceRules, type PriceBandInput } from "@bsn/core";
import { Button } from "@bsn/ui/web";
import { useTranslation } from "@bsn/i18n";
import { getBrowserClient } from "../../lib/supabase/browser";
import { cardClass, type T } from "./format";
import type { OwnerData } from "./OwnerVenue";
import { fieldClass } from "../ui/SelectField";
import { Checkbox } from "../ui/Checkbox";

const toTime = (m: number) =>
  `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

/** One row per (weekday, band) in the DB -> one editable band per identical (start, end, price) with its weekdays. */
function bandsFrom(rules: OwnerData["rules"]): PriceBandInput[] {
  const map = new Map<string, PriceBandInput>();
  for (const r of rules) {
    const key = `${r.start_min}-${r.end_min}-${r.price_vnd}`;
    const b = map.get(key) ?? {
      days: [],
      start: toTime(r.start_min),
      end: toTime(r.end_min),
      price: r.price_vnd,
    };
    b.days.push(r.dow);
    map.set(key, b);
  }
  return [...map.values()]
    .map((b) => ({ ...b, days: b.days.sort() }))
    .sort((a, b) => a.start.localeCompare(b.start));
}

export function OwnerPrices({ data, reload }: { data: OwnerData; reload: () => Promise<void> }) {
  const { t } = useTranslation("booking");
  const { t: tc } = useTranslation("courts");
  const tt = t as unknown as T;
  const client = getBrowserClient();
  const [bands, setBands] = useState<PriceBandInput[]>(() => bandsFrom(data.rules));
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const patch = (i: number, p: Partial<PriceBandInput>) =>
    setBands((cur) => cur.map((b, j) => (j === i ? { ...b, ...p } : b)));

  async function save() {
    const res = await ownerSetPriceRules(client, data.venue.id, bands);
    setMsg(
      res.ok
        ? { ok: true, text: tt("owner.saved") }
        : { ok: false, text: tt(bookingErrorKey(res.error)) },
    );
    if (res.ok) await reload();
  }

  return (
    <div className="flex flex-col gap-3" data-testid="owner-prices">
      <h2 className="text-heading font-semibold">{t("owner.prices")}</h2>
      <p className="text-caption text-muted">{t("owner.pricesHint")}</p>
      <ul className="flex flex-col gap-2">
        {bands.map((b, i) => (
          <li key={i} className={cardClass} data-testid="price-band">
            <div className="flex flex-wrap gap-2" role="group" aria-label={t("owner.prices")}>
              {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                <label key={d} className="flex min-h-touch items-center gap-2 text-body">
                  <Checkbox
                    checked={b.days.includes(d)}
                    onChange={(e) =>
                      patch(i, {
                        days: e.target.checked
                          ? [...b.days, d].sort()
                          : b.days.filter((x) => x !== d),
                      })
                    }
                  />
                  {(tc as unknown as T)(`day.${DOW_LABELS[d - 1]}`)}
                </label>
              ))}
            </div>
            <div className="flex flex-wrap gap-3">
              <label className="flex flex-col gap-1 text-body">
                {t("owner.bandFrom")}
                <input
                  type="time"
                  value={b.start}
                  onChange={(e) => patch(i, { start: e.target.value })}
                  className={fieldClass}
                  data-testid="band-start"
                />
              </label>
              <label className="flex flex-col gap-1 text-body">
                {t("owner.bandTo")}
                <input
                  type="time"
                  value={b.end}
                  onChange={(e) => patch(i, { end: e.target.value })}
                  className={fieldClass}
                  data-testid="band-end"
                />
              </label>
              <label className="flex flex-col gap-1 text-body">
                {t("owner.bandPrice")}
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={b.price}
                  onChange={(e) => patch(i, { price: Number(e.target.value) })}
                  className={fieldClass}
                  data-testid="band-price"
                />
              </label>
            </div>
            <Button
              variant="ghost"
              onPress={() => setBands((cur) => cur.filter((_, j) => j !== i))}
            >
              {t("owner.removeBand")}
            </Button>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          testID="add-band"
          onPress={() =>
            setBands((cur) => [
              ...cur,
              { days: [1, 2, 3, 4, 5], start: "06:00", end: "22:00", price: 100000 },
            ])
          }
        >
          {t("owner.addBand")}
        </Button>
        <Button testID="save-prices" onPress={save}>
          {t("owner.save")}
        </Button>
      </div>
      {msg ? (
        <p
          role={msg.ok ? "status" : "alert"}
          className={`text-body ${msg.ok ? "font-semibold" : "text-danger"}`}
          data-testid="prices-message"
        >
          {msg.text}
        </p>
      ) : null}
    </div>
  );
}
