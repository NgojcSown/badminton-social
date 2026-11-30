"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { filterCourts, isOpenNow, ratingLabel, type CourtRow, type OpeningHours } from "@bsn/core";
import { useTranslation } from "@bsn/i18n";
import { CourtMap } from "./CourtMap";
import { priceLine } from "./format";

interface RegionRow {
  province_code: string;
  province_name_vi: string;
  province_name_en: string;
  district_code: string;
  district_name_vi: string;
  district_name_en: string;
}

const PRICE_STEPS = [80000, 120000, 200000];
const field = "min-h-touch rounded-input border border-control bg-card px-3 text-body";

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
        <div className="flex flex-wrap items-end gap-2" role="search">
          <input
            type="search"
            aria-label={t("search")}
            placeholder={t("searchPlaceholder")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            data-testid="court-search"
            className={`${field} min-w-[min(12rem,100%)] flex-1`}
          />
          <select
            aria-label={t("field.province")}
            value={province}
            onChange={(e) => {
              setProvince(e.target.value);
              setDistrict("");
            }}
            data-testid="filter-province"
            className={field}
          >
            <option value="">{t("allProvinces")}</option>
            {provinces.map((p) => (
              <option key={p.province_code} value={p.province_code}>
                {vi ? p.province_name_vi : p.province_name_en}
              </option>
            ))}
          </select>
          <select
            aria-label={t("field.district")}
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            data-testid="filter-district"
            className={field}
          >
            <option value="">{t("allDistricts")}</option>
            {districts.map((d) => (
              <option key={`${d.province_code}-${d.district_code}`} value={d.district_code}>
                {vi ? d.district_name_vi : d.district_name_en}
              </option>
            ))}
          </select>
          <select
            aria-label={t("field.priceMin")}
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            data-testid="filter-price"
            className={field}
          >
            <option value="">{t("anyPrice")}</option>
            {PRICE_STEPS.map((p) => (
              <option key={p} value={p}>
                {t("priceUpTo", { price: fmt(p) })}
              </option>
            ))}
          </select>
          <label className="flex min-h-touch items-center gap-2 text-body">
            <input
              type="checkbox"
              className="h-6 w-6 shrink-0"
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
                  className={`rounded-card border bg-card p-4 shadow-e1 ${selected === c.id ? "border-primary" : "border-border"}`}
                >
                  <Link
                    href={`/courts/${c.id}`}
                    className="inline-flex min-h-touch items-center text-body font-semibold text-primary"
                  >
                    {c.name}
                  </Link>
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
                  {c.is_sample ? <p className="text-caption text-muted">{t("sample")}</p> : null}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
