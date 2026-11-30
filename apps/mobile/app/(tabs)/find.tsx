import { useCallback, useEffect, useState } from "react";
import { FlatList, Pressable, Text, useWindowDimensions, View } from "react-native";
import {
  DEFAULT_RADIUS_KM,
  PLAY_STYLES,
  SEARCH_RADIUS_KM,
  SKILL_LEVELS,
  addSlot,
  fetchMyInvites,
  fetchMySlots,
  fetchRegions,
  formatTime,
  hasHomeLocation,
  inviteActions,
  removeSlot,
  respondToInvite,
  searchPartners,
  sendInvite,
  setHomeFromDistrict,
  type AvailabilitySlot,
  type InviteStatus,
  type InviteWithPeople,
  type PartnerFilters,
  type PartnerResult,
  type RegionRow,
  type Weekday,
  WEEKDAYS,
} from "@bsn/core";
import { Button, EmptyState } from "@bsn/ui/native";
import { useTranslation } from "@bsn/i18n";
import { InviteModal } from "../../components/partners/InviteModal";
import { useSession } from "../../lib/auth";
import { supabase } from "../../lib/supabase";
import { isLargeText } from "../../lib/large-text";
import { useTabBarInset } from "../../lib/tab-bar-inset";

type Tab = "search" | "availability" | "invites";
type T = (key: string, opts?: Record<string, unknown>) => string;

function Chip({
  label,
  selected,
  onPress,
  testID,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  testID?: string;
}) {
  // R3-5: a label that wraps to two lines gets a smaller radius and more padding, so the first letter
  // never touches the curve.
  const wraps = isLargeText(useWindowDimensions().fontScale);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      testID={testID}
      onPress={onPress}
      className={`min-h-touch justify-center border ${wraps ? "rounded-2xl px-5 py-2" : "rounded-full px-4"} ${selected ? "border-primary bg-primary" : "border-control bg-card"}`}
    >
      <Text
        className={`text-body font-semibold ${selected ? "text-primary-foreground" : "text-foreground"}`}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styleKey = (s: string) => `style${s[0]!.toUpperCase()}${s.slice(1)}`;

export default function FindScreen() {
  const { t } = useTranslation("partners");
  const session = useSession();
  const userId = session?.user.id ?? null;
  const [tab, setTab] = useState<Tab>("search");
  if (!userId) return null;
  const tabs: [Tab, string][] = [
    ["search", "tabSearch"],
    ["availability", "tabAvailability"],
    ["invites", "tabInvites"],
  ];
  return (
    <View className="flex-1 bg-canvas">
      <View className="gap-3 p-4">
        <View className="flex-row flex-wrap gap-2" accessibilityRole="tablist">
          {tabs.map(([k, label]) => (
            <Chip
              key={k}
              testID={`partners-tab-${k}`}
              label={t(label as "title")}
              selected={tab === k}
              onPress={() => setTab(k)}
            />
          ))}
        </View>
      </View>
      {tab === "search" ? <SearchTab userId={userId} /> : null}
      {tab === "availability" ? <AvailabilityTab userId={userId} /> : null}
      {tab === "invites" ? <InvitesTab userId={userId} /> : null}
    </View>
  );
}

function SearchTab({ userId }: { userId: string }) {
  const tabInset = useTabBarInset();
  const { t, i18n } = useTranslation("partners");
  const tt = t as unknown as T;
  const vi = i18n.language === "vi";
  const [located, setLocated] = useState<boolean | null>(null);
  const [locError, setLocError] = useState(false);
  const [regions, setRegions] = useState<RegionRow[]>([]);
  const [radius, setRadius] = useState(DEFAULT_RADIUS_KM);
  const [minLevel, setMinLevel] = useState<number | undefined>();
  const [style, setStyle] = useState<PartnerFilters["playStyle"]>();
  const [mine, setMine] = useState(false);
  const [results, setResults] = useState<PartnerResult[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [searched, setSearched] = useState(false);
  const [status, setStatus] = useState<Record<string, string>>({});
  const [inviting, setInviting] = useState<PartnerResult | null>(null);

  useEffect(() => {
    void hasHomeLocation(supabase).then(setLocated);
    void fetchRegions(supabase).then(setRegions);
  }, []);

  const run = useCallback(
    async (offset: number) => {
      setLoading(true);
      setFailed(false);
      const page = await searchPartners(
        supabase,
        { maxKm: radius, minLevel, playStyle: style, matchMySlots: mine },
        offset,
      ).catch(() => null);
      setLoading(false);
      setSearched(true);
      if (!page) return setFailed(true);
      setResults((prev) => (offset ? [...prev, ...page.partners] : page.partners));
      setHasMore(page.hasMore);
    },
    [radius, minLevel, style, mine],
  );

  useEffect(() => {
    if (located) void run(0);
  }, [located, run]);

  async function invite(p: PartnerResult, message: string) {
    const r = await sendInvite(supabase, userId, { recipientId: p.id, message });
    const key = r.ok
      ? "inviteSent"
      : (
          {
            rate_limit: "inviteRateLimit",
            duplicate: "inviteDuplicate",
            not_allowed: "inviteNotAllowed",
            validation: "inviteInvalid",
            unknown: "inviteFailed",
          } as const
        )[r.error];
    setStatus((s) => ({ ...s, [p.id]: tt(key) }));
  }

  if (located === null) return null;
  if (!located) {
    return (
      <View className="gap-3 p-4" testID="partners-need-location">
        <Text className="text-body text-foreground">{t("needLocation")}</Text>
        <Text className="text-caption text-muted">{t("locationNote")}</Text>
        <Button
          onPress={async () => {
            setLocError(false);
            if (await setHomeFromDistrict(supabase)) setLocated(true);
            else setLocError(true);
          }}
        >
          {t("useMyDistrict")}
        </Button>
        {locError ? <Text className="text-caption text-danger">{t("locationFailed")}</Text> : null}
      </View>
    );
  }

  const districtName = (code: string | null) => {
    const r = regions.find((x) => x.district_code === code);
    return r ? (vi ? r.district_name_vi : r.district_name_en) : t("noDistrict");
  };

  return (
    <>
      <FlatList
        className="flex-1"
        contentContainerStyle={{ paddingBottom: tabInset }}
        contentContainerClassName="gap-3 px-4 pt-4"
        data={results}
        keyExtractor={(p) => p.id}
        refreshing={loading && results.length === 0}
        onRefresh={() => void run(0)}
        onEndReached={() => {
          if (hasMore && !loading) void run(results.length);
        }}
        ListHeaderComponent={
          <View className="gap-3">
            <Text className="text-caption text-muted">{t("radius")}</Text>
            <View className="flex-row flex-wrap gap-2">
              {SEARCH_RADIUS_KM.map((k) => (
                <Chip
                  key={k}
                  label={tt("radiusKm", { count: k })}
                  selected={radius === k}
                  onPress={() => setRadius(k)}
                />
              ))}
            </View>
            <Text className="text-caption text-muted">{t("levelMin")}</Text>
            <View className="flex-row flex-wrap gap-2">
              <Chip
                label={t("anyLevel")}
                selected={minLevel == null}
                onPress={() => setMinLevel(undefined)}
              />
              {SKILL_LEVELS.map((l) => (
                <Chip
                  key={l}
                  label={String(l)}
                  selected={minLevel === l}
                  onPress={() => setMinLevel(l)}
                />
              ))}
            </View>
            <Text className="text-caption text-muted">{t("playStyle")}</Text>
            <View className="flex-row flex-wrap gap-2">
              <Chip label={t("anyStyle")} selected={!style} onPress={() => setStyle(undefined)} />
              {PLAY_STYLES.map((s) => (
                <Chip
                  key={s}
                  label={tt(styleKey(s))}
                  selected={style === s}
                  onPress={() => setStyle(s)}
                />
              ))}
            </View>
            <Chip label={t("matchMySlots")} selected={mine} onPress={() => setMine((m) => !m)} />
          </View>
        }
        renderItem={({ item: p }) => (
          <View className="gap-2 rounded-card border border-border bg-card p-4">
            <Text className="text-body font-semibold text-foreground">{p.display_name ?? "—"}</Text>
            <Text className="text-caption text-muted">
              {[
                p.skill_level != null ? tt("level", { level: p.skill_level }) : null,
                p.play_style ? tt(styleKey(p.play_style)) : null,
                districtName(p.district_code),
                tt("distance", { km: p.distance_km }),
                p.overlap_slots > 0 ? tt("overlap", { count: p.overlap_slots }) : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </Text>
            {status[p.id] ? (
              <Text className="text-caption text-foreground">{status[p.id]}</Text>
            ) : (
              <Button variant="secondary" onPress={() => setInviting(p)} testID={`invite-${p.id}`}>
                {t("invite")}
              </Button>
            )}
          </View>
        )}
        ListEmptyComponent={
          failed ? (
            <View className="gap-2">
              <Text className="text-body text-danger">{t("loadFailed")}</Text>
              <Button variant="secondary" onPress={() => void run(0)}>
                {t("retry")}
              </Button>
            </View>
          ) : searched && !loading ? (
            <EmptyState title={t("empty")} description={t("emptyHint")} />
          ) : (
            <View />
          )
        }
      />
      <InviteModal
        name={inviting?.display_name ?? "—"}
        visible={inviting !== null}
        onClose={() => setInviting(null)}
        onSend={(message) => {
          const p = inviting;
          setInviting(null);
          if (p) void invite(p, message);
        }}
      />
    </>
  );
}

// Preset ranges keep the native form to taps (no time picker dependency yet).
const PRESETS = [
  { key: "morning", start: "06:00", end: "10:00" },
  { key: "afternoon", start: "14:00", end: "17:00" },
  { key: "evening", start: "18:00", end: "21:00" },
] as const;

function AvailabilityTab({ userId }: { userId: string }) {
  const tabInset = useTabBarInset();
  const { t } = useTranslation("partners");
  const tt = t as unknown as T;
  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [weekday, setWeekday] = useState<Weekday>(2);
  const [error, setError] = useState(false);
  const reload = useCallback(() => void fetchMySlots(supabase).then(setSlots), []);
  useEffect(reload, [reload]);

  return (
    <FlatList
      className="flex-1"
      contentContainerStyle={{ paddingBottom: tabInset }}
      contentContainerClassName="gap-3 px-4 pt-4"
      data={slots}
      keyExtractor={(s) => s.id}
      ListHeaderComponent={
        <View className="gap-3">
          <Text className="text-caption text-muted">{t("slotsHint")}</Text>
          <View className="flex-row flex-wrap gap-2">
            {WEEKDAYS.map((d) => (
              <Chip
                key={d}
                label={tt(`days.${d}`)}
                selected={weekday === d}
                onPress={() => setWeekday(d)}
              />
            ))}
          </View>
          <View className="flex-row flex-wrap gap-2">
            {PRESETS.map((p) => (
              <Button
                key={p.key}
                variant="secondary"
                onPress={async () => {
                  setError(false);
                  if (await addSlot(supabase, userId, { weekday, start: p.start, end: p.end }))
                    reload();
                  else setError(true);
                }}
              >
                {`${t("addSlot")} ${p.start}–${p.end}`}
              </Button>
            ))}
          </View>
          {error ? <Text className="text-caption text-danger">{t("slotFailed")}</Text> : null}
        </View>
      }
      renderItem={({ item: s }) => (
        <View className="flex-row items-center justify-between rounded-card border border-border bg-card p-3">
          <Text className="text-body text-foreground">
            {tt(`days.${s.weekday}`)} · {formatTime(s.start_time)}–{formatTime(s.end_time)}
          </Text>
          <Button
            variant="ghost"
            accessibilityLabel={t("removeSlot")}
            onPress={async () => {
              if (await removeSlot(supabase, s.id)) reload();
            }}
          >
            ✕
          </Button>
        </View>
      )}
      ListEmptyComponent={<Text className="text-body text-muted">{t("slotsEmpty")}</Text>}
    />
  );
}

const STATUS_KEY: Record<InviteStatus, string> = {
  pending: "statusPending",
  accepted: "statusAccepted",
  declined: "statusDeclined",
  cancelled: "statusCancelled",
};
const ACTION_KEY = { accepted: "accept", declined: "decline", cancelled: "cancel" } as const;

function InvitesTab({ userId }: { userId: string }) {
  const tabInset = useTabBarInset();
  const { t } = useTranslation("partners");
  const tt = t as unknown as T;
  const [invites, setInvites] = useState<InviteWithPeople[] | null>(null);
  const [error, setError] = useState(false);
  const reload = useCallback(() => void fetchMyInvites(supabase).then(setInvites), []);
  useEffect(reload, [reload]);
  if (!invites) return null;

  return (
    <FlatList
      className="flex-1"
      contentContainerStyle={{ paddingBottom: tabInset }}
      contentContainerClassName="gap-3 px-4 pt-4"
      data={invites}
      keyExtractor={(i) => i.id}
      refreshing={false}
      onRefresh={reload}
      ListHeaderComponent={
        error ? <Text className="text-caption text-danger">{t("actionFailed")}</Text> : <View />
      }
      renderItem={({ item: i }) => (
        <View className="gap-2 rounded-card border border-border bg-card p-4">
          <Text className="text-body font-semibold text-foreground">
            {i.sender_id === userId
              ? tt("inviteFromMe", { name: i.recipient_name ?? "—" })
              : tt("inviteFrom", { name: i.sender_name ?? "—" })}
          </Text>
          <Text className="text-caption text-muted">
            {[tt(STATUS_KEY[i.status as InviteStatus]), i.court_name].filter(Boolean).join(" · ")}
          </Text>
          {i.message ? <Text className="text-body text-foreground">{i.message}</Text> : null}
          <View className="flex-row flex-wrap gap-2">
            {inviteActions(i, userId).map((a) => (
              <Button
                key={a}
                variant={a === "accepted" ? "primary" : "secondary"}
                testID={`invite-${a}-${i.id}`}
                onPress={async () => {
                  setError(false);
                  if (await respondToInvite(supabase, i.id, a as Exclude<InviteStatus, "pending">))
                    reload();
                  else setError(true);
                }}
              >
                {tt(ACTION_KEY[a as keyof typeof ACTION_KEY])}
              </Button>
            ))}
          </View>
        </View>
      )}
      ListEmptyComponent={<EmptyState title={t("invitesEmpty")} />}
    />
  );
}
