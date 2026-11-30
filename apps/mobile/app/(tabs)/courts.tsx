import { useCallback, useEffect, useMemo, useState } from "react";
import { FlatList, Pressable, Switch, Text, TextInput, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import {
  fetchCourts,
  fetchRegions,
  filterCourts,
  isOpenNow,
  ratingLabel,
  type CourtRow,
  type OpeningHours,
} from "@bsn/core";
import { useTranslation } from "@bsn/i18n";
import { GlassView } from "@bsn/ui/native";
import { RegionPicker } from "../../components/courts/RegionPicker";
import { CourtMapView } from "../../components/courts/CourtMapView";
import { supabase } from "../../lib/supabase";
import { useTabBarInset } from "../../lib/tab-bar-inset";

type Region = Awaited<ReturnType<typeof fetchRegions>>[number];
const PRICE_STEPS = [80000, 120000, 200000];

function Chip({
  label,
  active,
  onPress,
  testID,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  testID?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      className={`min-h-touch justify-center rounded-full border px-4 ${active ? "border-primary bg-primary" : "border-control bg-card"}`}
    >
      <Text
        className={`text-body font-semibold ${active ? "text-primary-foreground" : "text-foreground"}`}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export default function CourtsScreen() {
  const tabInset = useTabBarInset();
  const { t, i18n } = useTranslation("courts");
  const router = useRouter();
  const vi = i18n.language === "vi";
  const [courts, setCourts] = useState<CourtRow[]>([]);
  const [regions, setRegions] = useState<Region[]>([]);
  const [query, setQuery] = useState("");
  const [province, setProvince] = useState("");
  const [district, setDistrict] = useState("");
  const [maxPrice, setMaxPrice] = useState<number | undefined>();
  const [openNow, setOpenNow] = useState(false);
  const [view, setView] = useState<"list" | "map">("list");
  const [selected, setSelected] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      void fetchCourts(supabase).then(setCourts);
    }, []),
  );
  useEffect(() => {
    void fetchRegions(supabase).then(setRegions);
  }, []);

  const provinces = [...new Map(regions.map((r) => [r.province_code, r])).values()];
  const districts = regions.filter((r) => !province || r.province_code === province);
  const visible = useMemo(
    () =>
      filterCourts(courts, {
        query,
        provinceCode: province || undefined,
        districtCode: district || undefined,
        maxPriceVnd: maxPrice,
        openNow,
      }),
    [courts, query, province, district, maxPrice, openNow],
  );

  const header = (
    <GlassView level="strong" radius="card" style={{ marginBottom: 8 }}>
      <View className="gap-2 p-3">
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t("searchPlaceholder")}
          accessibilityLabel={t("search")}
          testID="court-search"
          className="min-h-touch rounded-full border border-control bg-card px-4 text-body text-foreground"
        />
        <View className="flex-row gap-2">
          <RegionPicker
            title={t("pickProvince")}
            allLabel={t("allProvinces")}
            value={province}
            testID="province-picker"
            options={provinces.map((p) => ({
              value: p.province_code,
              label: vi ? p.province_name_vi : p.province_name_en,
            }))}
            onChange={(v) => {
              setProvince(v);
              setDistrict("");
            }}
          />
          <RegionPicker
            title={t("pickDistrict")}
            allLabel={t("allDistricts")}
            value={district}
            testID="district-picker"
            options={districts.map((d) => ({
              value: d.district_code,
              label: vi ? d.district_name_vi : d.district_name_en,
            }))}
            onChange={setDistrict}
          />
        </View>
        <View className="flex-row flex-wrap gap-2">
          <Chip
            label={t("anyPrice")}
            active={maxPrice === undefined}
            onPress={() => setMaxPrice(undefined)}
          />
          {PRICE_STEPS.map((p) => (
            <Chip
              key={p}
              label={t("priceUpTo", { price: p.toLocaleString(vi ? "vi-VN" : "en-US") })}
              active={maxPrice === p}
              testID={`price-${p}`}
              onPress={() => setMaxPrice(p)}
            />
          ))}
        </View>
        <View className="min-h-touch flex-row items-center justify-between">
          <Text className="text-body text-foreground">{t("openNow")}</Text>
          <Switch value={openNow} onValueChange={setOpenNow} testID="filter-open-now" />
        </View>
        <View className="flex-row items-center justify-between">
          <Text className="text-caption text-muted" testID="court-count">
            {t("resultCount", { count: visible.length })}
          </Text>
          <View className="flex-row gap-1">
            <Chip
              label={t("viewList")}
              active={view === "list"}
              onPress={() => setView("list")}
              testID="view-list"
            />
            <Chip
              label={t("viewMap")}
              active={view === "map"}
              onPress={() => setView("map")}
              testID="view-map"
            />
          </View>
        </View>
        {view === "map" ? (
          <CourtMapView
            courts={visible}
            selectedId={selected}
            onSelect={setSelected}
            onOpen={(id) => router.push({ pathname: "/court/[id]", params: { id } })}
          />
        ) : null}
        <Pressable
          onPress={() => router.push("/court/suggest")}
          testID="suggest-court"
          accessibilityRole="link"
          className="min-h-touch justify-center"
        >
          <Text className="text-body font-semibold text-primary">{t("suggestCta")}</Text>
        </Pressable>
      </View>
    </GlassView>
  );

  return (
    <FlatList
      className="flex-1 bg-canvas"
      contentContainerStyle={{ paddingBottom: tabInset }}
      contentContainerClassName="p-4 gap-3"
      data={visible}
      keyExtractor={(c) => c.id}
      ListHeaderComponent={header}
      ListEmptyComponent={<Text className="text-body text-muted">{t("noResults")}</Text>}
      renderItem={({ item: c }) => {
        const rating = ratingLabel(c);
        return (
          <Pressable
            onPress={() => router.push({ pathname: "/court/[id]", params: { id: c.id } })}
            testID="court-item"
            accessibilityRole="link"
            className={`rounded-card border bg-card p-4 ${selected === c.id ? "border-primary" : "border-border"}`}
          >
            <Text className="text-body font-semibold text-foreground">{c.name}</Text>
            <Text className="text-body text-muted">{c.address}</Text>
            <Text className="text-caption text-muted">
              {t("courtCount", { count: c.court_count })}
              {rating ? ` · ★ ${rating} (${c.rating_count})` : ""}
              {" · "}
              {isOpenNow(c.opening_hours as OpeningHours) ? t("openStatus") : t("closedStatus")}
            </Text>
          </Pressable>
        );
      }}
    />
  );
}
