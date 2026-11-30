"use client";

import Link from "next/link";
import { StatusChip, type StatusTone } from "../ui/Chip";
import { useCallback, useEffect, useState } from "react";
import {
  MAX_ENTRIES_LIMIT,
  SKILL_LEVELS,
  TOURNAMENT_BRACKETS,
  TOURNAMENT_FORMATS,
  TOURNAMENT_STATUSES,
  createTournament,
  fetchCourts,
  fetchMyMatches,
  fetchRegions,
  listClubs,
  listTournaments,
  validateTournament,
  type ClubListItem,
  type CourtRow,
  type MyTournamentMatch,
  type RegionRow,
  type TournamentFormat,
  type TournamentListItem,
  type TournamentStatus,
} from "@bsn/core";
import { Button, EmptyState, Heading, Screen, Text, TextInput } from "@bsn/ui/web";
import { formatDate, normalizeLocale, useTranslation } from "@bsn/i18n";
import { getBrowserClient } from "../../lib/supabase/browser";
import { formatWhen } from "../clubs/shared";
import { cardClass, type T } from "./shared";
import { SelectField, fieldClass } from "../ui/SelectField";

type Tab = "all" | "mine" | "matches";

export function TournamentsView({ userId }: { userId: string }) {
  const { t } = useTranslation("tournaments");
  const [tab, setTab] = useState<Tab>("all");
  const [creating, setCreating] = useState(false);
  const [version, setVersion] = useState(0);
  const tabs: [Tab, string][] = [
    ["all", "tabAll"],
    ["mine", "tabMine"],
    ["matches", "tabMatches"],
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
              data-testid={`tournaments-tab-${k}`}
              onClick={() => setTab(k)}
              className={`min-h-touch rounded-full px-4 text-label font-semibold ${
                tab === k ? "bg-primary text-primary-foreground" : "text-foreground"
              }`}
            >
              {t(label as "title")}
            </button>
          ))}
        </div>
        <div className="ml-auto">
          <Button onPress={() => setCreating(true)} testID="open-create-tournament">
            {t("create")}
          </Button>
        </div>
      </div>
      {creating ? (
        <CreateTournamentForm
          onClose={() => setCreating(false)}
          onCreated={() => {
            setCreating(false);
            setTab("mine");
            setVersion((v) => v + 1);
          }}
        />
      ) : null}
      {tab === "matches" ? (
        <MyMatches key={`m${version}`} userId={userId} />
      ) : (
        <TournamentList key={`${tab}${version}`} mine={tab === "mine"} />
      )}
    </Screen>
  );
}

export function TournamentCard({ item, t }: { item: TournamentListItem; t: T }) {
  const locale = normalizeLocale(useTranslation().i18n.language);
  return (
    <li className={cardClass} data-testid="tournament-card">
      <Link href={`/tournaments/${item.id}`} className="text-h3 font-bold text-primary">
        {item.name}
      </Link>
      <Text variant="muted">
        {formatDate(item.starts_on, locale)}
        {item.ends_on !== item.starts_on ? ` → ${formatDate(item.ends_on, locale)}` : ""}
        {item.court_name ? ` · ${item.court_name}` : ""}
      </Text>
      <Text>
        {t(`formats.${item.format}`)} · {t(`brackets.${item.bracket_type}`)} ·{" "}
        {t("levelRange", { min: item.level_min, max: item.level_max })}
      </Text>
      <div className="flex flex-wrap items-center gap-2">
        <StatusChip tone={STATUS_TONE[item.status]}>{t(`statuses.${item.status}`)}</StatusChip>
        <Text variant="caption">
          {t("entries", { count: item.entry_count, max: item.max_entries })}
          {item.my_entry_status ? ` · ${t(`entryStatuses.${item.my_entry_status}`)}` : ""}
        </Text>
      </div>
    </li>
  );
}

const STATUS_TONE: Record<TournamentStatus, StatusTone> = {
  draft: "info",
  registration_open: "success",
  in_progress: "warning",
  finished: "info",
};

function TournamentList({ mine }: { mine: boolean }) {
  const { t, i18n } = useTranslation("tournaments");
  const tt = t as unknown as T;
  const client = getBrowserClient();
  const vi = i18n.language === "vi";
  const [regions, setRegions] = useState<RegionRow[]>([]);
  const [province, setProvince] = useState("");
  const [format, setFormat] = useState<"" | TournamentFormat>("");
  const [status, setStatus] = useState<"" | TournamentStatus>("");
  const [items, setItems] = useState<TournamentListItem[] | null>(null);
  const [hasMore, setHasMore] = useState(false);

  useEffect(() => {
    void fetchRegions(client).then(setRegions);
  }, [client]);
  const provinces = [...new Map(regions.map((r) => [r.province_code, r])).values()];

  const load = useCallback(
    async (offset: number) => {
      const page = await listTournaments(client, {
        mine,
        province: province || undefined,
        format: format || undefined,
        status: status || undefined,
        offset,
      });
      setItems((prev) => (offset ? [...(prev ?? []), ...page.tournaments] : page.tournaments));
      setHasMore(page.hasMore);
    },
    [client, mine, province, format, status],
  );
  useEffect(() => {
    void load(0);
  }, [load]);

  return (
    <section className="flex flex-col gap-3" aria-label={t("title")}>
      {/* Label above the select, like the courts and partners filters (C m7). */}
      <div className="grid gap-2 sm:grid-cols-3" data-testid="tournament-filters">
        <label className="flex flex-col gap-1 text-body">
          {t("province")}
          <SelectField
            value={province}
            data-testid="filter-province"
            onChange={(e) => setProvince(e.target.value)}
          >
            <option value="">{t("filterAny")}</option>
            {provinces.map((p) => (
              <option key={p.province_code} value={p.province_code}>
                {vi ? p.province_name_vi : p.province_name_en}
              </option>
            ))}
          </SelectField>
        </label>
        <label className="flex flex-col gap-1 text-body">
          {t("format")}
          <SelectField
            value={format}
            data-testid="filter-format"
            onChange={(e) => setFormat(e.target.value as "" | TournamentFormat)}
          >
            <option value="">{t("filterAny")}</option>
            {TOURNAMENT_FORMATS.map((f) => (
              <option key={f} value={f}>
                {tt(`formats.${f}`)}
              </option>
            ))}
          </SelectField>
        </label>
        <label className="flex flex-col gap-1 text-body">
          {t("status")}
          <SelectField
            value={status}
            data-testid="filter-status"
            onChange={(e) => setStatus(e.target.value as "" | TournamentStatus)}
          >
            <option value="">{t("filterAny")}</option>
            {TOURNAMENT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {tt(`statuses.${s}`)}
              </option>
            ))}
          </SelectField>
        </label>
      </div>
      {items && items.length === 0 ? <EmptyState title={t("empty")} /> : null}
      <ul className="grid gap-3 md:grid-cols-2" data-testid="tournament-list">
        {(items ?? []).map((it) => (
          <TournamentCard key={it.id} item={it} t={tt} />
        ))}
      </ul>
      {hasMore ? (
        <Button variant="secondary" onPress={() => void load(items?.length ?? 0)}>
          …
        </Button>
      ) : null}
    </section>
  );
}

function MyMatches({ userId }: { userId: string }) {
  const { t, i18n } = useTranslation("tournaments");
  const tt = t as unknown as T;
  const [items, setItems] = useState<MyTournamentMatch[] | null>(null);
  useEffect(() => {
    void fetchMyMatches(getBrowserClient(), userId).then(setItems);
  }, [userId]);
  if (items && items.length === 0) return <EmptyState title={t("emptyMatches")} />;
  return (
    <ul className="grid gap-3 md:grid-cols-2" data-testid="my-matches">
      {(items ?? []).map((m) => (
        <li key={m.id} className={cardClass} data-testid="my-match">
          <Link href={`/tournaments/${m.tournament_id}`} className="font-bold text-primary">
            {m.tournament_name}
          </Link>
          <Text>vs {m.opponent_label || t("tbd")}</Text>
          <Text variant="caption">
            {tt(`matchStatuses.${m.status}`)}
            {m.scheduled_at ? ` · ${formatWhen(m.scheduled_at, i18n.language)}` : ""}
            {m.court_label ? ` · ${m.court_label}` : ""}
          </Text>
          {m.games.length > 0 ? (
            <Text variant="caption">{m.games.map((g) => `${g.a}–${g.b}`).join(" · ")}</Text>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

function CreateTournamentForm({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: () => void;
}) {
  const { t, i18n } = useTranslation("tournaments");
  const tt = t as unknown as T;
  const client = getBrowserClient();
  const vi = i18n.language === "vi";
  const [regions, setRegions] = useState<RegionRow[]>([]);
  const [courts, setCourts] = useState<CourtRow[]>([]);
  const [clubs, setClubs] = useState<ClubListItem[]>([]);
  const [f, setF] = useState({
    name: "",
    description: "",
    province: "",
    district: "",
    court: "",
    club: "",
    startsOn: "",
    endsOn: "",
    format: "singles" as TournamentFormat,
    bracket: "groups_knockout" as (typeof TOURNAMENT_BRACKETS)[number],
    levelMin: "1",
    levelMax: "7",
    maxEntries: "16",
  });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const set = (k: keyof typeof f, v: string) => setF((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    void fetchRegions(client).then(setRegions);
    void fetchCourts(client).then(setCourts);
    void listClubs(client, { mine: true }).then((p) =>
      setClubs(p.clubs.filter((c) => c.my_role === "owner" || c.my_role === "admin")),
    );
  }, [client]);
  const provinces = [...new Map(regions.map((r) => [r.province_code, r])).values()];

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const input = {
      name: f.name,
      description: f.description,
      clubId: f.club || null,
      provinceCode: f.province,
      districtCode: f.district,
      courtId: f.court || null,
      startsOn: f.startsOn,
      endsOn: f.endsOn || f.startsOn,
      format: f.format,
      bracketType: f.bracket,
      levelMin: Number(f.levelMin),
      levelMax: Number(f.levelMax),
      maxEntries: Number(f.maxEntries),
    };
    if (validateTournament(input)) return setError("validation");
    setSaving(true);
    const r = await createTournament(client, input);
    setSaving(false);
    if (!r.ok) return setError(r.error);
    onCreated();
  }

  const select = (
    key: keyof typeof f,
    label: string,
    options: { value: string; label: string }[],
    extra?: { blank?: string },
  ) => (
    <label className="flex flex-col gap-1 text-body">
      {label}
      <SelectField
        value={f[key]}
        data-testid={`tournament-${key}`}
        onChange={(e) => set(key, e.target.value)}
      >
        {extra?.blank !== undefined ? <option value="">{extra.blank}</option> : null}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </SelectField>
    </label>
  );
  const levels = SKILL_LEVELS.map((l) => ({ value: String(l), label: String(l) }));
  return (
    <form onSubmit={submit} className={cardClass} data-testid="create-tournament-form">
      <Heading level={2}>{t("create")}</Heading>
      <TextInput
        label={t("name")}
        value={f.name}
        onChangeText={(v) => set("name", v)}
        testID="tournament-name"
      />
      <TextInput
        label={t("description")}
        value={f.description}
        onChangeText={(v) => set("description", v)}
        testID="tournament-description"
      />
      {select(
        "province",
        t("province"),
        provinces.map((p) => ({
          value: p.province_code,
          label: vi ? p.province_name_vi : p.province_name_en,
        })),
        { blank: "" },
      )}
      {select(
        "district",
        t("district"),
        regions
          .filter((r) => r.province_code === f.province)
          .map((r) => ({
            value: r.district_code,
            label: vi ? r.district_name_vi : r.district_name_en,
          })),
        { blank: "" },
      )}
      {select(
        "court",
        t("court"),
        courts
          .filter((c) => c.province_code === f.province)
          .map((c) => ({ value: c.id, label: c.name })),
        { blank: t("noCourt") },
      )}
      {clubs.length > 0
        ? select(
            "club",
            "Club",
            clubs.map((c) => ({ value: c.id, label: c.name })),
            { blank: "—" },
          )
        : null}
      <label className="flex flex-col gap-1 text-body">
        {t("startsOn")}
        <input
          type="date"
          className={fieldClass}
          value={f.startsOn}
          data-testid="tournament-startsOn"
          onChange={(e) => set("startsOn", e.target.value)}
        />
      </label>
      <label className="flex flex-col gap-1 text-body">
        {t("endsOn")}
        <input
          type="date"
          className={fieldClass}
          value={f.endsOn}
          data-testid="tournament-endsOn"
          onChange={(e) => set("endsOn", e.target.value)}
        />
      </label>
      {select(
        "format",
        t("format"),
        TOURNAMENT_FORMATS.map((x) => ({ value: x, label: tt(`formats.${x}`) })),
      )}
      {select(
        "bracket",
        t("bracket"),
        TOURNAMENT_BRACKETS.map((x) => ({ value: x, label: tt(`brackets.${x}`) })),
      )}
      {select("levelMin", t("levelMin"), levels)}
      {select("levelMax", t("levelMax"), levels)}
      <TextInput
        label={t("maxEntries")}
        value={f.maxEntries}
        onChangeText={(v) =>
          set("maxEntries", v.replace(/\D/g, "").slice(0, String(MAX_ENTRIES_LIMIT).length))
        }
        testID="tournament-maxEntries"
      />
      {error ? (
        <p role="alert" className="text-caption text-danger">
          {tt(`error.${error}`)}
        </p>
      ) : null}
      <div className="flex gap-2">
        <Button submit loading={saving} testID="tournament-submit">
          {t("save")}
        </Button>
        <Button variant="ghost" onPress={onClose}>
          ×
        </Button>
      </div>
    </form>
  );
}
