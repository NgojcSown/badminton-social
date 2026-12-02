"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { filterCourts, isOpenNow, ratingLabel, type CourtRow, type OpeningHours } from "@bsn/core";
import { useTranslation } from "@bsn/i18n";
import { CourtMap } from "./CourtMap";
import { priceLine } from "./format";
import { Checkbox } from "../ui/Checkbox";
import { SelectField, fieldClass } from "../ui/SelectField";

interface RegionRow {
  province_code: string;
  province_name_vi: string;
  province_name_en: string;
  district_code: string;
  district_name_vi: string;
  district_name_en: string;
}

const PRICE_STEPS = [80000, 120000, 200000];
// One column at phone width, then a grid, so the selects share one width and right edge (W10).
const filterGrid = {
  list: "grid gap-2 sm:grid-cols-2 lg:grid-cols-[minmax(12rem,1fr)_repeat(3,minmax(0,13rem))]",
  map: "grid gap-2",
};

export function CourtExplorer({ courts, regions }: { courts: CourtRow[]; regions: RegionRow[] }) {
  const { t, i18n } = useTranslation("courts");
  const vi = i18n.language === "vi";
  const [query, setQuery] = useState("");
  const [province, setProvince] = useState("");
  const [district, setDistrict] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [openNow, setOpenNow] = useState(false);
  const [view, setView] = useState<"list" | "map">("list");
  const [selected, setSelected] = useState<string | null>(null);

  const provinces = [...new Map(regions.map((r) => [r.province_code, r])).values()];
  const districts = regions.filter((r) => !province || r.province_code === province);
  const visible = useMemo(
    () =>
      filterCourts(courts, {
        query,
        provinceCode: province || undefined,
        districtCode: district || undefined,
        maxPriceVnd: maxPrice ? Number(maxPrice) : undefined,
        openNow,
      }),
    [courts, query, province, district, maxPrice, openNow],
  );
  const fmt = (n: number) => n.toLocaleString(vi ? "vi-VN" : "en-US");

  const mapView = view === "map";
  // Map view: the map fills the area and the search/results panel floats on it as an opaque card (no blur over the canvas).
  const panel = mapView
    ? "flex flex-col gap-3 rounded-panel border border-border bg-card p-3 shadow-e3 md:relative md:z-10 md:m-3 md:max-h-[calc(100%-1.5rem)] md:w-96 md:overflow-y-auto"
    : "flex flex-col gap-3";

  return (
    <div className={mapView ? "relative flex flex-col gap-3 md:h-[680px]" : "flex flex-col gap-3"}>
      {mapView ? (
        <div className="md:absolute md:inset-0">
          <CourtMap courts={visible} selectedId={selected} onSelect={setSelected} />
        </div>
      ) : null}
      <div className={panel}>
        <div className={filterGrid[mapView ? "map" : "list"]} role="search">
          <input
            type="search"
            aria-label={t("search")}
            placeholder={t("searchPlaceholder")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            data-testid="court-search"
            className={`${fieldClass} w-full min-w-0 ${mapView ? "" : "sm:col-span-2 lg:col-span-1"}`}
          />
          <SelectField
            aria-label={t("field.province")}
            value={province}
            onChange={(e) => {
              setProvince(e.target.value);
              setDistrict("");
            }}
            data-testid="filter-province"
          >
            <option value="">{t("allProvinces")}</option>
            {provinces.map((p) => (
              <option key={p.province_code} value={p.province_code}>
                {vi ? p.province_name_vi : p.province_name_en}
              </option>
            ))}
          </SelectField>
          <SelectField
            aria-label={t("field.district")}
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            data-testid="filter-district"
          >
            <option value="">{t("allDistricts")}</option>
            {districts.map((d) => (
              <option key={`${d.province_code}-${d.district_code}`} value={d.district_code}>
                {vi ? d.district_name_vi : d.district_name_en}
              </option>
            ))}
          </SelectField>
          <SelectField
            aria-label={t("field.priceMin")}
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            data-testid="filter-price"
          >
            <option value="">{t("anyPrice")}</option>
            {PRICE_STEPS.map((p) => (
              <option key={p} value={p}>
                {t("priceUpTo", { price: fmt(p) })}
              </option>
            ))}
          </SelectField>
          <label className="col-span-full flex min-h-touch items-center gap-2 justify-self-start text-body">
            <Checkbox
              checked={openNow}
              onChange={(e) => setOpenNow(e.target.checked)}
              data-testid="filter-open-now"
            />
            {t("openNow")}
          </label>
        </div>

        <div className="flex items-center justify-between gap-2">
          <p className="text-caption text-muted" data-testid="court-count" aria-live="polite">
            {t("resultCount", { count: visible.length })}
          </p>
          <div role="group" className="flex gap-1">
            {(["list", "map"] as const).map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={view === v}
                data-testid={`view-${v}`}
                onClick={() => setView(v)}
                className={`min-h-touch rounded-full px-4 text-body font-semibold ${view === v ? "bg-primary text-primary-foreground" : "border border-control bg-card text-foreground"}`}
              >
                {t(v === "list" ? "viewList" : "viewMap")}
              </button>
            ))}
          </div>
        </div>

        {visible.some((c) => c.is_sample) ? (
          <p role="note" className="text-label text-muted" data-testid="sample-notice">
            {t("sampleNotice")}
          </p>
        ) : null}

        {visible.length === 0 ? (
          <p className="text-body text-muted">{t("noResults")}</p>
        ) : (
          <ul
            className={mapView ? "flex flex-col gap-3" : "grid gap-3 md:grid-cols-2"}
            data-testid="court-list"
          >
            {visible.map((c) => {
              const rating = ratingLabel(c);
              const price = priceLine(c, t as never, i18n.language);
              return (
                <li
                  key={c.id}
                  data-testid="court-item"
                  aria-current={selected === c.id || undefined}
                  className={`relative flex flex-col gap-1 rounded-card border bg-card p-4 shadow-e1 ${selected === c.id ? "border-primary" : "border-border"}`}
                >
                  {/* The whole card is the target, so the title keeps its own line height and
                      every card has the same title-to-address gap (W11). */}
                  <h2 className="text-body font-semibold">
                    <Link
                      href={`/courts/${c.id}`}
                      className="text-primary after:absolute after:inset-0 after:rounded-card"
                    >
                      {c.name}
                    </Link>
                  </h2>
                  <p className="text-body text-muted">{c.address}</p>
                  <p className="text-caption text-muted">
                    {t("courtCount", { count: c.court_count })}
                    {price ? ` · ${price}` : ""}
                    {rating ? ` · ★ ${rating} (${c.rating_count})` : ""}
                    {" · "}
                    {isOpenNow(c.opening_hours as OpeningHours)
                      ? t("openStatus")
                      : t("closedStatus")}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
