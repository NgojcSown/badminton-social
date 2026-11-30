"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  CLUB_JOIN_POLICIES,
  SESSION_MAX_SLOTS,
  SKILL_LEVELS,
  createClub,
  createSession,
  fetchCourts,
  fetchRegions,
  joinClub,
  listClubs,
  listSessions,
  validateClub,
  validateSession,
  type ClubJoinPolicy,
  type ClubListItem,
  type CourtRow,
  type RegionRow,
  type SessionListItem,
} from "@bsn/core";
import { Button, EmptyState, Heading, Screen, Text, TextInput } from "@bsn/ui/web";
import { useTranslation } from "@bsn/i18n";
import { getBrowserClient } from "../../lib/supabase/browser";
import { SessionCard, cardClass, vnLocalToIso, type T } from "./shared";
import { SelectField, fieldClass } from "../ui/SelectField";

type Tab = "clubs" | "sessions" | "mine";

export function ClubsView() {
  const { t } = useTranslation("clubs");
  const [tab, setTab] = useState<Tab>("clubs");
  const [form, setForm] = useState<"club" | "session" | null>(null);
  const [version, setVersion] = useState(0);
  const tabs: [Tab, string][] = [
    ["clubs", "tabClubs"],
    ["sessions", "tabSessions"],
    ["mine", "tabMine"],
  ];
  return (
    <Screen>
      <Heading level={1}>{t("title")}</Heading>
      <div className="flex flex-wrap items-center gap-2">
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
              data-testid={`clubs-tab-${k}`}
              onClick={() => setTab(k)}
              className={`min-h-touch rounded-full px-4 text-label font-semibold ${
                tab === k ? "bg-primary text-primary-foreground" : "text-foreground"
              }`}
            >
              {t(label as "title")}
            </button>
          ))}
        </div>
        {/* Below sm a full-width row of two equal buttons under the tabs, not two floating right
            (audit E W12); both secondary so neither outweighs the other. */}
        <div className="grid w-full grid-cols-2 gap-2 sm:ml-auto sm:flex sm:w-auto">
          <Button
            variant="secondary"
            onPress={() => setForm("session")}
            testID="open-create-session"
          >
            {t("createSession")}
          </Button>
          <Button variant="secondary" onPress={() => setForm("club")} testID="open-create-club">
            {t("create")}
          </Button>
        </div>
      </div>
      {form === "club" ? (
        <CreateClubForm
          onClose={() => setForm(null)}
          onCreated={() => {
            setForm(null);
            setVersion((v) => v + 1);
          }}
        />
      ) : null}
      {form === "session" ? (
        <CreateSessionForm
          onClose={() => setForm(null)}
          onCreated={() => {
            setForm(null);
            setTab("mine");
            setVersion((v) => v + 1);
          }}
        />
      ) : null}
      {tab === "clubs" ? <ClubList key={`c${version}`} /> : null}
      {tab === "sessions" ? <SessionList key={`s${version}`} mine={false} /> : null}
      {tab === "mine" ? (
        <>
          <ClubList key={`mc${version}`} mine />
          <Heading level={2}>{t("tabSessions")}</Heading>
          <SessionList key={`ms${version}`} mine />
        </>
      ) : null}
    </Screen>
  );
}

function ClubList({ mine = false }: { mine?: boolean }) {
  const { t } = useTranslation("clubs");
  const tt = t as unknown as T;
  const client = getBrowserClient();
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<ClubListItem[] | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (offset: number, q: string) => {
      const page = await listClubs(client, { query: q, mine, offset });
      setItems((prev) => (offset ? [...(prev ?? []), ...page.clubs] : page.clubs));
      setHasMore(page.hasMore);
    },
    [client, mine],
  );
  useEffect(() => {
    const id = setTimeout(() => void load(0, query), 250);
    return () => clearTimeout(id);
  }, [load, query]);

  async function join(id: string) {
    const r = await joinClub(client, id);
    if (!r.ok) return setError(r.error);
    setError(null);
    void load(0, query);
  }

  return (
    <section className="flex flex-col gap-3" aria-label={t("tabClubs")}>
      {mine ? null : (
        <TextInput
          label={t("searchPlaceholder")}
          value={query}
          onChangeText={setQuery}
          testID="club-search"
        />
      )}
      {error ? (
        <p role="alert" className="text-caption text-danger">
          {tt(`error.${error}`)}
        </p>
      ) : null}
      {items && items.length === 0 ? <EmptyState title={t("empty")} /> : null}
      <ul className="grid gap-3 md:grid-cols-2" data-testid="club-list">
        {(items ?? []).map((c) => (
          <li key={c.id} className={cardClass} data-testid="club-card">
            <Link
              href={`/clubs/${c.id}`}
              className="inline-flex min-h-touch items-center text-h3 font-bold text-primary"
            >
              {c.name}
            </Link>
            {c.description ? <Text variant="muted">{c.description}</Text> : null}
            <Text variant="caption">
              {t("members", { count: c.member_count })} ·{" "}
              {c.join_policy === "public" ? t("policyPublic") : t("policyApproval")}
            </Text>
            {c.my_status === "active" ? (
              <Text variant="caption">{tt(`role.${c.my_role}`)}</Text>
            ) : c.my_status === "pending" ? (
              <Text variant="caption">{t("requested")}</Text>
            ) : (
              <div>
                <Button variant="secondary" onPress={() => void join(c.id)} testID="join-club">
                  {t("join")}
                </Button>
              </div>
            )}
          </li>
        ))}
      </ul>
      {hasMore ? (
        <Button variant="secondary" onPress={() => void load(items?.length ?? 0, query)}>
          …
        </Button>
      ) : null}
    </section>
  );
}

function SessionList({ mine }: { mine: boolean }) {
  const { t, i18n } = useTranslation("clubs");
  const client = getBrowserClient();
  const [items, setItems] = useState<SessionListItem[] | null>(null);
  useEffect(() => {
    void listSessions(client, { mine }).then((p) => setItems(p.sessions));
  }, [client, mine]);
  if (items && items.length === 0) return <EmptyState title={t("emptySessions")} />;
  return (
    <ul className="grid gap-3 md:grid-cols-2" data-testid="session-list">
      {(items ?? []).map((s) => (
        <SessionCard key={s.id} s={s} locale={i18n.language} t={t as unknown as T} />
      ))}
    </ul>
  );
}

function CreateClubForm({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const { t, i18n } = useTranslation("clubs");
  const tt = t as unknown as T;
  const client = getBrowserClient();
  const vi = i18n.language === "vi";
  const [regions, setRegions] = useState<RegionRow[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [province, setProvince] = useState("");
  const [district, setDistrict] = useState("");
  const [policy, setPolicy] = useState<ClubJoinPolicy>("public");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    void fetchRegions(client).then(setRegions);
  }, [client]);
  const provinces = [...new Map(regions.map((r) => [r.province_code, r])).values()];

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const input = {
      name,
      description,
      provinceCode: province,
      districtCode: district,
      joinPolicy: policy,
    };
    if (validateClub(input)) return setError("validation");
    setSaving(true);
    const r = await createClub(client, input);
    setSaving(false);
    if (!r.ok) return setError(r.error);
    onCreated();
  }

  return (
    <form onSubmit={submit} className={cardClass} data-testid="create-club-form">
      <Heading level={2}>{t("create")}</Heading>
      <TextInput label={t("name")} value={name} onChangeText={setName} testID="club-name" />
      <TextInput
        label={t("description")}
        value={description}
        onChangeText={setDescription}
        testID="club-description"
      />
      <label className="flex flex-col gap-1 text-body">
        {t("province")}
        <SelectField
          value={province}
          data-testid="club-province"
          onChange={(e) => {
            setProvince(e.target.value);
            setDistrict("");
          }}
        >
          <option value="" />
          {provinces.map((p) => (
            <option key={p.province_code} value={p.province_code}>
              {vi ? p.province_name_vi : p.province_name_en}
            </option>
          ))}
        </SelectField>
      </label>
      <label className="flex flex-col gap-1 text-body">
        {t("district")}
        <SelectField
          value={district}
          data-testid="club-district"
          onChange={(e) => setDistrict(e.target.value)}
        >
          <option value="" />
          {regions
            .filter((r) => r.province_code === province)
            .map((r) => (
              <option key={r.district_code} value={r.district_code}>
                {vi ? r.district_name_vi : r.district_name_en}
              </option>
            ))}
        </SelectField>
      </label>
      <label className="flex flex-col gap-1 text-body">
        {t("policy")}
        <SelectField
          value={policy}
          data-testid="club-policy"
          onChange={(e) => setPolicy(e.target.value as ClubJoinPolicy)}
        >
          {CLUB_JOIN_POLICIES.map((p) => (
            <option key={p} value={p}>
              {p === "public" ? t("policyPublic") : t("policyApproval")}
            </option>
          ))}
        </SelectField>
      </label>
      {error ? (
        <p role="alert" className="text-caption text-danger">
          {tt(`error.${error}`)}
        </p>
      ) : null}
      <div className="flex gap-2">
        <Button submit loading={saving} testID="club-submit">
          {t("save")}
        </Button>
        <Button variant="ghost" onPress={onClose}>
          ×
        </Button>
      </div>
    </form>
  );
}

export function CreateSessionForm({
  clubId,
  onClose,
  onCreated,
}: {
  clubId?: string;
  onClose: () => void;
  onCreated: (id: string) => void;
}) {
  const { t } = useTranslation("clubs");
  const tt = t as unknown as T;
  const client = getBrowserClient();
  const [courts, setCourts] = useState<CourtRow[]>([]);
  const [clubs, setClubs] = useState<ClubListItem[]>([]);
  const [club, setClub] = useState(clubId ?? "");
  const [courtId, setCourtId] = useState("");
  const [title, setTitle] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [slots, setSlots] = useState("4");
  const [minLevel, setMinLevel] = useState("");
  const [maxLevel, setMaxLevel] = useState("");
  const [cost, setCost] = useState("0");
  const [visibility, setVisibility] = useState<"public" | "club">("public");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void fetchCourts(client).then(setCourts);
    void listClubs(client, { mine: true }).then((p) =>
      setClubs(p.clubs.filter((c) => c.my_role === "owner" || c.my_role === "admin")),
    );
  }, [client]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!startsAt || !endsAt) return setError("validation");
    const input = {
      courtId,
      startsAt: vnLocalToIso(startsAt),
      endsAt: vnLocalToIso(endsAt),
      maxSlots: Number(slots),
      clubId: club || null,
      title,
      notes,
      minLevel: minLevel ? Number(minLevel) : null,
      maxLevel: maxLevel ? Number(maxLevel) : null,
      totalCostVnd: Number(cost || 0),
      visibility: club ? visibility : ("public" as const),
    };
    if (validateSession(input)) return setError("validation");
    setSaving(true);
    const r = await createSession(client, input);
    setSaving(false);
    if (!r.ok) return setError(r.error);
    onCreated(r.value);
  }

  return (
    <form onSubmit={submit} className={cardClass} data-testid="create-session-form">
      <Heading level={2}>{t("createSession")}</Heading>
      <TextInput
        label={t("sessionTitle")}
        value={title}
        onChangeText={setTitle}
        testID="session-title"
      />
      <label className="flex flex-col gap-1 text-body">
        {t("court")}
        <SelectField
          value={courtId}
          data-testid="session-court"
          onChange={(e) => setCourtId(e.target.value)}
        >
          <option value="">{t("chooseCourt")}</option>
          {courts.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </SelectField>
      </label>
      {clubId ? null : (
        <label className="flex flex-col gap-1 text-body">
          {t("clubField")}
          <SelectField
            value={club}
            data-testid="session-club"
            onChange={(e) => setClub(e.target.value)}
          >
            <option value="">{t("clubOptional")}</option>
            {clubs.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </SelectField>
        </label>
      )}
      {club ? (
        <label className="flex flex-col gap-1 text-body">
          {t("visibility")}
          <SelectField
            value={visibility}
            data-testid="session-visibility"
            onChange={(e) => setVisibility(e.target.value as "public" | "club")}
          >
            <option value="public">{t("visPublic")}</option>
            <option value="club">{t("visClub")}</option>
          </SelectField>
        </label>
      ) : null}
      <label className="flex flex-col gap-1 text-body">
        {t("startsAt")}
        <input
          type="datetime-local"
          className={fieldClass}
          value={startsAt}
          data-testid="session-start"
          onChange={(e) => setStartsAt(e.target.value)}
        />
      </label>
      <label className="flex flex-col gap-1 text-body">
        {t("endsAt")}
        <input
          type="datetime-local"
          className={fieldClass}
          value={endsAt}
          data-testid="session-end"
          onChange={(e) => setEndsAt(e.target.value)}
        />
      </label>
      <label className="flex flex-col gap-1 text-body">
        {t("slots")}
        <input
          type="number"
          min={2}
          max={SESSION_MAX_SLOTS}
          className={fieldClass}
          value={slots}
          data-testid="session-slots"
          onChange={(e) => setSlots(e.target.value)}
        />
      </label>
      <div className="flex gap-2">
        {(
          [
            ["levelFrom", minLevel, setMinLevel],
            ["levelTo", maxLevel, setMaxLevel],
          ] as const
        ).map(([label, value, set]) => (
          <label key={label} className="flex flex-1 flex-col gap-1 text-body">
            {t(label)}
            <SelectField value={value} onChange={(e) => set(e.target.value)}>
              <option value="">{t("anyLevel")}</option>
              {SKILL_LEVELS.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </SelectField>
          </label>
        ))}
      </div>
      <label className="flex flex-col gap-1 text-body">
        {t("totalCost")}
        <input
          type="number"
          min={0}
          step={1000}
          className={fieldClass}
          value={cost}
          data-testid="session-cost"
          onChange={(e) => setCost(e.target.value)}
        />
      </label>
      <TextInput label={t("notes")} value={notes} onChangeText={setNotes} />
      {error ? (
        <p role="alert" className="text-caption text-danger">
          {tt(`error.${error}`)}
        </p>
      ) : null}
      <div className="flex gap-2">
        <Button submit loading={saving} testID="session-submit">
          {t("save")}
        </Button>
        <Button variant="ghost" onPress={onClose}>
          ×
        </Button>
      </div>
    </form>
  );
}
