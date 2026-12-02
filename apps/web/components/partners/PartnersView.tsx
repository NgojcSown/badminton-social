"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  DEFAULT_RADIUS_KM,
  INVITE_DAILY_LIMIT,
  PLAY_STYLES,
  SEARCH_RADIUS_KM,
  SKILL_LEVELS,
  WEEKDAYS,
  addSlot,
  fetchMyInvites,
  fetchMySlots,
  fetchRegions,
  formatTime,
  getDiscoverable,
  hasHomeLocation,
  inviteActions,
  removeSlot,
  respondToInvite,
  searchPartners,
  sendInvite,
  setDiscoverable,
  setHomeFromDistrict,
  setHomeLocation,
  validateFilters,
  validateSlot,
  type AvailabilitySlot,
  type InviteStatus,
  type InviteWithPeople,
  type PartnerFilters,
  type PartnerResult,
  type RegionRow,
  type Weekday,
} from "@bsn/core";
import { Button, EmptyState, Heading, Screen, Text } from "@bsn/ui/web";
import { useTranslation } from "@bsn/i18n";
import { getBrowserClient } from "../../lib/supabase/browser";
import { SelectField, fieldClass } from "../ui/SelectField";
import { Checkbox } from "../ui/Checkbox";

type Tab = "search" | "availability" | "invites";
type T = (key: string, opts?: Record<string, unknown>) => string;

export function PartnersView({ userId }: { userId: string }) {
  const { t } = useTranslation("partners");
  const [tab, setTab] = useState<Tab>("search");
  const tabs: [Tab, string][] = [
    ["search", "tabSearch"],
    ["availability", "tabAvailability"],
    ["invites", "tabInvites"],
  ];
  return (
    <Screen>
      <Heading level={1}>{t("title")}</Heading>
      <div
        role="tablist"
        aria-label={t("title")}
        className="inline-flex flex-wrap gap-1 rounded-full border border-border bg-card p-1"
      >
        {tabs.map(([k, label]) => (
          <button
            key={k}
            role="tab"
            type="button"
            aria-selected={tab === k}
            data-testid={`partners-tab-${k}`}
            onClick={() => setTab(k)}
            className={`min-h-touch rounded-full px-4 text-label font-semibold ${
              tab === k ? "bg-primary text-primary-foreground" : "text-foreground"
            }`}
          >
            {t(label as "title")}
          </button>
        ))}
      </div>
      {tab === "search" ? <SearchTab userId={userId} /> : null}
      {tab === "availability" ? <AvailabilityTab userId={userId} /> : null}
      {tab === "invites" ? <InvitesTab userId={userId} /> : null}
    </Screen>
  );
}

// ===== search =====

function SearchTab({ userId }: { userId: string }) {
  const { t, i18n } = useTranslation("partners");
  const tt = t as unknown as T;
  const client = getBrowserClient();
  const vi = i18n.language === "vi";
  const [located, setLocated] = useState<boolean | null>(null);
  const [regions, setRegions] = useState<RegionRow[]>([]);
  const [radius, setRadius] = useState(DEFAULT_RADIUS_KM);
  const [minLevel, setMinLevel] = useState("");
  const [maxLevel, setMaxLevel] = useState("");
  const [style, setStyle] = useState("");
  const [time, setTime] = useState<"any" | "mine" | "window">("any");
  const [weekday, setWeekday] = useState<Weekday>(2);
  const [from, setFrom] = useState("18:00");
  const [to, setTo] = useState("20:00");
  const [results, setResults] = useState<PartnerResult[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState<"filter" | "load" | null>(null);
  const [inviting, setInviting] = useState<string | null>(null);
  const [locError, setLocError] = useState<string | null>(null);
  const generation = useRef(0);

  useEffect(() => {
    void hasHomeLocation(client).then(setLocated);
    void fetchRegions(client).then(setRegions);
  }, [client]);

  const filters = useCallback((): PartnerFilters => {
    const f: PartnerFilters = { maxKm: radius };
    if (minLevel) f.minLevel = Number(minLevel);
    if (maxLevel) f.maxLevel = Number(maxLevel);
    if (style) f.playStyle = style as PartnerFilters["playStyle"];
    if (time === "mine") f.matchMySlots = true;
    if (time === "window") Object.assign(f, { weekday, from, to });
    return f;
  }, [radius, minLevel, maxLevel, style, time, weekday, from, to]);

  const run = useCallback(
    async (offset: number) => {
      const f = filters();
      if (validateFilters(f)) return setError("filter");
      const gen = ++generation.current;
      setLoading(true);
      setError(null);
      const page = await searchPartners(client, f, offset).catch(() => null);
      if (gen !== generation.current) return;
      setLoading(false);
      setSearched(true);
      if (!page) return setError("load");
      setResults((prev) => (offset ? [...prev, ...page.partners] : page.partners));
      setHasMore(page.hasMore);
    },
    [client, filters],
  );

  useEffect(() => {
    if (located) void run(0);
    // Initial search once the location is known; later searches are explicit.
  }, [located]);

  async function useGps() {
    setLocError(null);
    if (!navigator.geolocation) return setLocError(t("locationDenied"));
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const ok = await setHomeLocation(client, pos.coords.latitude, pos.coords.longitude);
        if (ok) setLocated(true);
        else setLocError(t("locationFailed"));
      },
      () => setLocError(t("locationDenied")),
      { maximumAge: 600_000, timeout: 10_000 },
    );
  }
  async function useDistrict() {
    setLocError(null);
    if (await setHomeFromDistrict(client)) setLocated(true);
    else setLocError(t("locationFailed"));
  }

  if (located === null) return null;
  if (!located) {
    return (
      <div className="flex flex-col gap-3" data-testid="partners-need-location">
        <Text>{t("needLocation")}</Text>
        <Text variant="caption">{t("locationNote")}</Text>
        <div className="flex flex-wrap gap-2">
          <Button onPress={() => void useGps()}>{t("useMyLocation")}</Button>
          <Button variant="secondary" onPress={() => void useDistrict()}>
            {t("useMyDistrict")}
          </Button>
        </div>
        {locError ? (
          <p role="alert" className="text-caption text-danger">
            {locError}
          </p>
        ) : null}
      </div>
    );
  }

  const levelOptions = (
    <>
      <option value="">{t("anyLevel")}</option>
      {SKILL_LEVELS.map((l) => (
        <option key={l} value={l}>
          {l}
        </option>
      ))}
    </>
  );
  const districtName = (code: string | null) => {
    const r = regions.find((x) => x.district_code === code);
    return r ? (vi ? r.district_name_vi : r.district_name_en) : t("noDistrict");
  };

  return (
    <>
      <DiscoverableToggle userId={userId} t={tt} />
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          void run(0);
        }}
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="flex flex-col gap-1 text-body">
            {t("radius")}
            <SelectField
              value={radius}
              onChange={(e) => setRadius(Number(e.target.value))}
              data-testid="filter-radius"
            >
              {SEARCH_RADIUS_KM.map((k) => (
                <option key={k} value={k}>
                  {tt("radiusKm", { count: k })}
                </option>
              ))}
            </SelectField>
          </label>
          <label className="flex flex-col gap-1 text-body">
            {t("levelMin")}
            <SelectField
              value={minLevel}
              onChange={(e) => setMinLevel(e.target.value)}
              data-testid="filter-min-level"
            >
              {levelOptions}
            </SelectField>
          </label>
          <label className="flex flex-col gap-1 text-body">
            {t("levelMax")}
            <SelectField
              value={maxLevel}
              onChange={(e) => setMaxLevel(e.target.value)}
              data-testid="filter-max-level"
            >
              {levelOptions}
            </SelectField>
          </label>
          <label className="flex flex-col gap-1 text-body">
            {t("playStyle")}
            <SelectField
              value={style}
              onChange={(e) => setStyle(e.target.value)}
              data-testid="filter-style"
            >
              <option value="">{t("anyStyle")}</option>
              {PLAY_STYLES.map((s) => (
                <option key={s} value={s}>
                  {tt(`style${s[0]!.toUpperCase()}${s.slice(1)}`)}
                </option>
              ))}
            </SelectField>
          </label>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-body">
            {t("availability")}
            <SelectField
              value={time}
              onChange={(e) => setTime(e.target.value as typeof time)}
              data-testid="filter-time"
            >
              <option value="any">{t("anyTime")}</option>
              <option value="mine">{t("matchMySlots")}</option>
              <option value="window">{t("specificTime")}</option>
            </SelectField>
          </label>
          {time === "window" ? (
            <>
              <label className="flex flex-col gap-1 text-body">
                {t("weekday")}
                <SelectField
                  value={weekday}
                  onChange={(e) => setWeekday(Number(e.target.value) as Weekday)}
                >
                  {WEEKDAYS.map((d) => (
                    <option key={d} value={d}>
                      {tt(`days.${d}`)}
                    </option>
                  ))}
                </SelectField>
              </label>
              <label className="flex flex-col gap-1 text-body">
                {t("from")}
                <input
                  type="time"
                  className={fieldClass}
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                />
              </label>
              <label className="flex flex-col gap-1 text-body">
                {t("to")}
                <input
                  type="time"
                  className={fieldClass}
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                />
              </label>
            </>
          ) : null}
          <Button submit loading={loading} loadingLabel={t("searching")} testID="partners-search">
            {t("search")}
          </Button>
        </div>
        {error === "filter" ? (
          <p role="alert" className="text-caption text-danger">
            {t("filterInvalid")}
          </p>
        ) : null}
      </form>

      {error === "load" ? (
        <div role="alert" className="flex items-center gap-2">
          <span className="text-body text-danger">{t("loadFailed")}</span>
          <Button variant="secondary" onPress={() => void run(0)}>
            {t("retry")}
          </Button>
        </div>
      ) : null}

      <ul className="grid gap-3 lg:grid-cols-2" data-testid="partners-list">
        {results.map((p) => (
          <li key={p.id} className="rounded-card border border-border bg-card shadow-e1 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-col gap-1">
                <Link
                  href={`/players/${p.id}`}
                  className="inline-flex min-h-touch items-center text-body font-semibold text-primary"
                >
                  {p.display_name ?? "—"}
                </Link>
                <Text variant="caption">
                  {[
                    p.skill_level != null ? tt("level", { level: p.skill_level }) : null,
                    p.play_style
                      ? tt(`style${p.play_style[0]!.toUpperCase()}${p.play_style.slice(1)}`)
                      : null,
                    districtName(p.district_code),
                    tt("distance", { km: p.distance_km }),
                    p.overlap_slots > 0 ? tt("overlap", { count: p.overlap_slots }) : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </Text>
              </div>
              <Button
                variant="secondary"
                onPress={() => setInviting(inviting === p.id ? null : p.id)}
                testID={`invite-${p.id}`}
              >
                {t("invite")}
              </Button>
            </div>
            {inviting === p.id ? (
              <InviteForm userId={userId} partner={p} onDone={() => setInviting(null)} t={tt} />
            ) : null}
          </li>
        ))}
      </ul>
      {searched && !loading && !error && results.length === 0 ? (
        <EmptyState title={t("empty")} description={t("emptyHint")} />
      ) : null}
      {hasMore ? (
        <Button
          variant="secondary"
          loading={loading}
          loadingLabel={t("loadMore")}
          onPress={() => void run(results.length)}
        >
          {t("loadMore")}
        </Button>
      ) : null}
    </>
  );
}

function DiscoverableToggle({ userId, t }: { userId: string; t: T }) {
  const client = getBrowserClient();
  // Unknown until loaded: the status line never claims a privacy state it has not read.
  // A failed read leaves it unknown (no status line) but still lets the player choose.
  const [on, setOn] = useState<boolean | null>(null);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    void getDiscoverable(client).then((stored) => {
      setOn((cur) => cur ?? stored);
      setLoaded(true);
    });
  }, [client, userId]);
  // UX-030: shown at the top as a status line, not after the 20th result.
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-card border border-border bg-card px-4 py-2">
      <p className="text-body font-semibold" data-testid="discoverable-status">
        {on === null ? "\u00a0" : on ? t("discoverableOn") : t("discoverableOff")}
      </p>
      <label className="flex min-h-touch items-center gap-2 text-body">
        <Checkbox
          checked={on ?? false}
          disabled={!loaded}
          data-testid="discoverable"
          onChange={async (e) => {
            const next = e.target.checked;
            setOn(next);
            if (!(await setDiscoverable(client, userId, next))) setOn(!next);
          }}
        />
        {t("discoverable")}
      </label>
    </div>
  );
}

function InviteForm({
  userId,
  partner,
  onDone,
  t,
}: {
  userId: string;
  partner: PartnerResult;
  onDone: () => void;
  t: T;
}) {
  const client = getBrowserClient();
  const [message, setMessage] = useState("");
  const [court, setCourt] = useState("");
  const [when, setWhen] = useState("");
  const [courts, setCourts] = useState<{ id: string; name: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    let query = client
      .from("courts")
      .select("id,name")
      .eq("status", "published")
      .order("name")
      .limit(100);
    if (partner.province_code) query = query.eq("province_code", partner.province_code);
    void query.then(({ data }) => setCourts(data ?? []));
  }, [client, partner.province_code]);

  async function submit() {
    setBusy(true);
    const r = await sendInvite(client, userId, {
      recipientId: partner.id,
      courtId: court || null,
      proposedAt: when ? new Date(when).toISOString() : null,
      message,
    });
    setBusy(false);
    if (r.ok) {
      setMsg({ ok: true, text: t("inviteSent") });
      setTimeout(onDone, 1200);
      return;
    }
    const key = {
      rate_limit: "inviteRateLimit",
      duplicate: "inviteDuplicate",
      not_allowed: "inviteNotAllowed",
      validation: "inviteInvalid",
      unknown: "inviteFailed",
    }[r.error];
    setMsg({ ok: false, text: t(key, { count: INVITE_DAILY_LIMIT }) });
  }

  return (
    <form
      className="mt-3 flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <Heading level={3}>{t("inviteTo", { name: partner.display_name ?? "" })}</Heading>
      <label className="flex flex-col gap-1 text-body">
        {t("inviteCourt")}
        <SelectField value={court} onChange={(e) => setCourt(e.target.value)}>
          <option value="">{t("inviteNoCourt")}</option>
          {courts.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </SelectField>
      </label>
      <label className="flex flex-col gap-1 text-body">
        {t("inviteWhen")}
        <input
          type="datetime-local"
          className={fieldClass}
          value={when}
          onChange={(e) => setWhen(e.target.value)}
        />
      </label>
      <label className="flex flex-col gap-1 text-body">
        {t("inviteMessage")}
        <textarea
          className="min-h-touch rounded-md border border-control bg-background px-3 py-2 text-body"
          maxLength={280}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
      </label>
      <div>
        <Button submit loading={busy} loadingLabel={t("inviteSend")} testID="invite-send">
          {t("inviteSend")}
        </Button>
      </div>
      {msg ? (
        <p
          role={msg.ok ? "status" : "alert"}
          className={`text-caption ${msg.ok ? "text-foreground" : "text-danger"}`}
        >
          {msg.text}
        </p>
      ) : null}
    </form>
  );
}

// ===== availability =====

function AvailabilityTab({ userId }: { userId: string }) {
  const { t } = useTranslation("partners");
  const tt = t as unknown as T;
  const client = getBrowserClient();
  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [weekday, setWeekday] = useState<Weekday>(2);
  const [start, setStart] = useState("18:00");
  const [end, setEnd] = useState("20:00");
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(() => void fetchMySlots(client).then(setSlots), [client]);
  useEffect(reload, [reload]);

  async function add() {
    setError(null);
    if (validateSlot({ weekday, start, end })) return setError(t("slotInvalid"));
    if (!(await addSlot(client, userId, { weekday, start, end }))) return setError(t("slotFailed"));
    reload();
  }

  return (
    <div className="flex flex-col gap-3">
      <Heading level={2}>{t("slotsTitle")}</Heading>
      <Text variant="muted">{t("slotsHint")}</Text>
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          void add();
        }}
      >
        <label className="flex flex-col gap-1 text-body">
          {t("weekday")}
          <SelectField
            value={weekday}
            onChange={(e) => setWeekday(Number(e.target.value) as Weekday)}
            data-testid="slot-weekday"
          >
            {WEEKDAYS.map((d) => (
              <option key={d} value={d}>
                {tt(`days.${d}`)}
              </option>
            ))}
          </SelectField>
        </label>
        <label className="flex flex-col gap-1 text-body">
          {t("from")}
          <input
            type="time"
            className={fieldClass}
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1 text-body">
          {t("to")}
          <input
            type="time"
            className={fieldClass}
            value={end}
            onChange={(e) => setEnd(e.target.value)}
          />
        </label>
        <Button submit testID="slot-add">
          {t("addSlot")}
        </Button>
      </form>
      {error ? (
        <p role="alert" className="text-caption text-danger">
          {error}
        </p>
      ) : null}
      {slots.length === 0 ? <Text variant="muted">{t("slotsEmpty")}</Text> : null}
      <ul className="flex flex-col gap-2" data-testid="slot-list">
        {slots.map((s) => (
          <li
            key={s.id}
            className="flex items-center justify-between rounded-md border border-border p-3"
          >
            <span className="text-body">
              {tt(`days.${s.weekday}`)} · {formatTime(s.start_time)}–{formatTime(s.end_time)}
            </span>
            <Button
              variant="ghost"
              accessibilityLabel={t("removeSlot")}
              onPress={async () => {
                if (await removeSlot(client, s.id)) reload();
              }}
            >
              ✕
            </Button>
          </li>
        ))}
      </ul>
      <Text variant="caption">{t("slotsLimit")}</Text>
    </div>
  );
}

// ===== invites =====

const STATUS_KEY: Record<InviteStatus, string> = {
  pending: "statusPending",
  accepted: "statusAccepted",
  declined: "statusDeclined",
  cancelled: "statusCancelled",
};
const ACTION_KEY = { accepted: "accept", declined: "decline", cancelled: "cancel" } as const;

function InvitesTab({ userId }: { userId: string }) {
  const { t, i18n } = useTranslation("partners");
  const tt = t as unknown as T;
  const client = getBrowserClient();
  const [invites, setInvites] = useState<InviteWithPeople[] | null>(null);
  const [error, setError] = useState(false);

  const reload = useCallback(() => void fetchMyInvites(client).then(setInvites), [client]);
  useEffect(reload, [reload]);

  if (!invites) return null;
  if (invites.length === 0) return <EmptyState title={t("invitesEmpty")} />;
  return (
    <>
      {error ? (
        <p role="alert" className="text-caption text-danger">
          {t("actionFailed")}
        </p>
      ) : null}
      <ul className="flex flex-col gap-3" data-testid="invite-list">
        {invites.map((i) => {
          const mine = i.sender_id === userId;
          return (
            <li
              key={i.id}
              className="flex flex-col gap-2 rounded-card border border-border bg-card shadow-e1 p-4"
            >
              <span className="text-body font-semibold">
                {mine
                  ? tt("inviteFromMe", { name: i.recipient_name ?? "—" })
                  : tt("inviteFrom", { name: i.sender_name ?? "—" })}
              </span>
              <Text variant="caption">
                {[
                  tt(STATUS_KEY[i.status as InviteStatus]),
                  i.court_name,
                  i.proposed_at
                    ? new Date(i.proposed_at).toLocaleString(i18n.language, {
                        timeZone: "Asia/Ho_Chi_Minh",
                      })
                    : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </Text>
              {i.message ? <Text>{i.message}</Text> : null}
              <div className="flex flex-wrap gap-2">
                {inviteActions(i, userId).map((a) => (
                  <Button
                    key={a}
                    variant={a === "accepted" ? "primary" : "secondary"}
                    testID={`invite-${a}-${i.id}`}
                    onPress={async () => {
                      setError(false);
                      if (
                        await respondToInvite(client, i.id, a as Exclude<InviteStatus, "pending">)
                      )
                        reload();
                      else setError(true);
                    }}
                  >
                    {tt(ACTION_KEY[a as keyof typeof ACTION_KEY])}
                  </Button>
                ))}
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
