"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { PriceRule } from "@bsn/core";
import { Heading, Screen } from "@bsn/ui/web";
import { useTranslation } from "@bsn/i18n";
import { getBrowserClient } from "../../lib/supabase/browser";
import { OwnerCalendar } from "./OwnerCalendar";
import { OwnerPrices } from "./OwnerPrices";
import { Reconciliation } from "./Reconciliation";
import { OwnerSettings } from "./OwnerSettings";
import { OwnerUnits } from "./OwnerUnits";
import type { T } from "./format";

export interface VenueRow {
  id: string;
  name: string;
  opening_hours: Record<string, { open: string; close: string }>;
  slot_minutes: number;
  cancel_cutoff_hours: number;
  booking_enabled: boolean;
}
export interface UnitRow {
  id: string;
  name: string;
  active: boolean;
}
export interface AccountRow {
  bank_bin: string;
  account_no: string;
  account_name: string;
}
export interface OwnerData {
  venue: VenueRow;
  units: UnitRow[];
  rules: (PriceRule & { id: string })[];
  account: AccountRow | null;
}

const TABS = ["calendar", "units", "prices", "payments", "settings"] as const;

export function OwnerVenue({ courtId }: { courtId: string }) {
  const { t } = useTranslation("booking");
  const tt = t as unknown as T;
  const client = getBrowserClient();
  const [data, setData] = useState<OwnerData | null | undefined>(undefined);
  const [tab, setTab] = useState<(typeof TABS)[number]>("calendar");

  const load = useCallback(async () => {
    const [venue, units, rules, account] = await Promise.all([
      client
        .from("courts")
        .select("id,name,opening_hours,slot_minutes,cancel_cutoff_hours,booking_enabled")
        .eq("id", courtId)
        .maybeSingle(),
      client.from("court_units").select("id,name,active").eq("court_id", courtId).order("name"),
      client
        .from("court_price_rules")
        .select("id,dow,start_min,end_min,price_vnd")
        .eq("court_id", courtId),
      client
        .from("court_payment_accounts")
        .select("bank_bin,account_no,account_name")
        .eq("court_id", courtId)
        .maybeSingle(),
    ]);
    setData(
      venue.data
        ? {
            venue: venue.data as unknown as VenueRow,
            units: units.data ?? [],
            rules: rules.data ?? [],
            account: account.data,
          }
        : null,
    );
  }, [client, courtId]);
  useEffect(() => {
    void load();
  }, [load]);

  if (data === undefined) return <Screen>…</Screen>;
  if (data === null) {
    return (
      <Screen>
        <p className="text-body">{t("error.not_found")}</p>
      </Screen>
    );
  }
  return (
    <Screen>
      <Link href="/owner" className="text-body font-semibold text-primary">
        {t("owner.back")}
      </Link>
      <Heading level={1}>{data.venue.name}</Heading>
      <div
        role="tablist"
        aria-label={t("owner.title")}
        className="inline-flex flex-wrap gap-1 rounded-full border border-border bg-card p-1"
      >
        {TABS.map((k) => (
          <button
            key={k}
            role="tab"
            type="button"
            aria-selected={tab === k}
            data-testid={`tab-${k}`}
            onClick={() => setTab(k)}
            className={`min-h-touch rounded-full px-3 text-label ${tab === k ? "bg-primary font-bold text-primary-foreground" : "text-foreground"}`}
          >
            {tt(`owner.tabs.${k}`)}
          </button>
        ))}
      </div>
      <div role="tabpanel">
        {tab === "calendar" ? <OwnerCalendar data={data} /> : null}
        {tab === "units" ? <OwnerUnits data={data} reload={load} /> : null}
        {tab === "prices" ? <OwnerPrices data={data} reload={load} /> : null}
        {tab === "payments" ? <Reconciliation courtId={courtId} /> : null}
        {tab === "settings" ? <OwnerSettings data={data} reload={load} /> : null}
      </div>
    </Screen>
  );
}
