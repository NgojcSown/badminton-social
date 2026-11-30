import { useCallback, useEffect, useMemo, useState } from "react";
import { FlatList, Pressable, Text, TextInput, useWindowDimensions, View } from "react-native";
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
import { CHIP_MAX_FONT_SCALE } from "@bsn/ui/native";
import { Ionicons } from "@expo/vector-icons";
import { Chip, ChipRow } from "../../components/Chip";
import { RegionPicker } from "../../components/courts/RegionPicker";
import { Segmented } from "../../components/Segmented";
import { CourtMapView } from "../../components/courts/CourtMapView";
import { supabase } from "../../lib/supabase";
import { useThemeColors } from "../../lib/theme";
import { isLargeText } from "../../lib/large-text";
import { useTabBarInset } from "../../lib/tab-bar-inset";

type Region = Awaited<ReturnType<typeof fetchRegions>>[number];
/** R2-5: the 24/16 token leading is ~1.5x; at accessibility sizes it scales into 4-line titles, so tighten it (20/16 = 1.25x). */
const CARD_TEXT_TIGHT = { lineHeight: 20 } as const;
const PRICE_STEPS = [80000, 120000, 200000];

export default function CourtsScreen() {
  const tabInset = useTabBarInset();
  const largeText = isLargeText(useWindowDimensions().fontScale);
  const theme = useThemeColors();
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
    <View className="gap-2 pb-2">
      <View className="min-h-touch flex-row items-center rounded-full border border-control bg-card px-4">
        <Ionicons
          name="search"
          size={18}
          color={theme.muted}
          accessibilityElementsHidden
          importantForAccessibility="no"
        />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t("searchPlaceholder")}
          placeholderTextColor={theme.muted}
          accessibilityLabel={t("search")}
          testID="court-search"
          returnKeyType="search"
          maxFontSizeMultiplier={CHIP_MAX_FONT_SCALE}
          className="min-h-touch flex-1 py-0 pl-2 text-body text-foreground"
        />
      </View>
      <ChipRow testID="court-filters" fade>
        <RegionPicker
          compact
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
          compact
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
        <Chip
          label={t("anyPrice")}
          selected={maxPrice === undefined}
          testID="price-any"
          onPress={() => setMaxPrice(undefined)}
        />
        {PRICE_STEPS.map((p) => (
          <Chip
            key={p}
            label={t("priceUpTo", { price: p.toLocaleString(vi ? "vi-VN" : "en-US") })}
            selected={maxPrice === p}
            testID={`price-${p}`}
            onPress={() => setMaxPrice(p)}
          />
        ))}
        <Chip
          label={t("openNow")}
          selected={openNow}
          testID="filter-open-now"
          onPress={() => setOpenNow((v) => !v)}
        />
      </ChipRow>
      <View className="flex-row items-center justify-between gap-2">
        <Text
          maxFontSizeMultiplier={CHIP_MAX_FONT_SCALE}
          className="shrink text-caption text-muted"
          testID="court-count"
        >
          {t("resultCount", { count: visible.length })}
        </Text>
        <Segmented
          value={view}
          onChange={setView}
          options={[
            { value: "list", label: t("viewList"), testID: "view-list" },
            { value: "map", label: t("viewMap"), testID: "view-map" },
          ]}
        />
      </View>
      {view === "map" ? (
        <CourtMapView
          courts={visible}
          selectedId={selected}
          onSelect={setSelected}
          onOpen={(id) => router.push({ pathname: "/court/[id]", params: { id } })}
        />
      ) : null}
    </View>
  );

  const footer = (
    <Pressable
      onPress={() => router.push("/court/suggest")}
      testID="suggest-court"
      accessibilityRole="link"
      className="min-h-touch items-center justify-center"
    >
      <Text className="text-body font-semibold text-primary">{t("suggestCta")}</Text>
    </Pressable>
  );

  return (
    <FlatList
      className="flex-1 bg-canvas"
      contentContainerStyle={{ paddingBottom: tabInset }}
      contentContainerClassName="px-4 pt-4 gap-3"
      data={visible}
      keyExtractor={(c) => c.id}
      ListHeaderComponent={header}
      ListFooterComponent={footer}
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
            <Text
              style={largeText ? CARD_TEXT_TIGHT : undefined}
              className="text-body font-semibold text-foreground"
            >
              {c.name}
            </Text>
            <Text style={largeText ? CARD_TEXT_TIGHT : undefined} className="text-body text-muted">
              {c.address}
            </Text>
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
