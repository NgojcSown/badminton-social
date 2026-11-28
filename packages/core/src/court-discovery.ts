import { DAYS, type CourtRow, type Day, type OpeningHours } from "./courts";

export const VN_TIME_ZONE = "Asia/Ho_Chi_Minh";

const WEEKDAY: Record<string, Day> = {
  Mon: "mon",
  Tue: "tue",
  Wed: "wed",
  Thu: "thu",
  Fri: "fri",
  Sat: "sat",
  Sun: "sun",
};

/** Day of week and "HH:MM" in Vietnam time (courts are all in Vietnam, whatever the device time zone). */
export function vietnamClock(now: Date): { day: Day; hhmm: string } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: VN_TIME_ZONE,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return { day: WEEKDAY[get("weekday")] ?? DAYS[0], hhmm: `${get("hour")}:${get("minute")}` };
}

/** True when `hours` has an open interval covering `now` (Vietnam time). Missing/null day = closed. */
export function isOpenNow(hours: OpeningHours, now: Date = new Date()): boolean {
  const { day, hhmm } = vietnamClock(now);
  const h = hours[day];
  return !!h && hhmm >= h.open && hhmm < h.close;
}

export interface CourtFilters {
  /** Free text, matched against name and address (case/diacritics-insensitive). */
  query?: string;
  provinceCode?: string;
  districtCode?: string;
  /** Keeps courts whose cheapest price is at or below this VND/hour (courts with no price are kept). */
  maxPriceVnd?: number;
  openNow?: boolean;
}

function fold(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
}

export function filterCourts(
  courts: CourtRow[],
  filters: CourtFilters,
  now: Date = new Date(),
): CourtRow[] {
  const q = filters.query?.trim() ? fold(filters.query.trim()) : "";
  return courts.filter((c) => {
    if (filters.provinceCode && c.province_code !== filters.provinceCode) return false;
    if (filters.districtCode && c.district_code !== filters.districtCode) return false;
    if (filters.maxPriceVnd !== undefined) {
      const lowest = c.price_min_vnd ?? c.price_max_vnd;
      if (lowest !== null && lowest > filters.maxPriceVnd) return false;
    }
    if (filters.openNow && !isOpenNow(c.opening_hours as OpeningHours, now)) return false;
    if (q && !fold(`${c.name} ${c.address}`).includes(q)) return false;
    return true;
  });
}

// ===== contact deep links =====

/** Digits (and a leading +) only; null when nothing dialable remains. */
export function normalizePhone(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/[^\d+]/g, "");
  return /\d{6,}/.test(cleaned) ? cleaned : null;
}

export function telUrl(phone: string | null | undefined): string | null {
  const n = normalizePhone(phone);
  return n ? `tel:${n}` : null;
}

/** Zalo opens a chat from a phone number via https://zalo.me/<number> (national format, no +84 or 0 prefix issues). */
export function zaloUrl(zalo: string | null | undefined): string | null {
  const n = normalizePhone(zalo);
  if (!n) return null;
  const national = n.startsWith("+84") ? `0${n.slice(3)}` : n;
  return `https://zalo.me/${national.replace(/^\+/, "")}`;
}

// ===== map provider (configurable, keyless OpenStreetMap by default) =====

export interface MapConfig {
  /** Raster tile URL template with {z}/{x}/{y}. */
  tileUrl: string;
  attribution: string;
  maxZoom: number;
  tileSize: number;
}

export const OSM_TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
export const OSM_ATTRIBUTION = "© OpenStreetMap contributors";

/** Env overrides let a keyed provider (Goong/Vietmap/MapTiler…) replace OSM without code changes. */
export function resolveMapConfig(env: {
  tileUrl?: string | undefined;
  attribution?: string | undefined;
}): MapConfig {
  const custom = env.tileUrl?.trim();
  return {
    tileUrl: custom || OSM_TILE_URL,
    attribution: env.attribution?.trim() || (custom ? "" : OSM_ATTRIBUTION),
    maxZoom: 19,
    tileSize: 256,
  };
}

/** Initial map view: the courts' bounding box, or central Hà Nội when there are none. */
export function courtBounds(
  courts: Pick<CourtRow, "lat" | "lng">[],
): [[number, number], [number, number]] | null {
  if (courts.length === 0) return null;
  let minLng = Infinity,
    minLat = Infinity,
    maxLng = -Infinity,
    maxLat = -Infinity;
  for (const c of courts) {
    minLng = Math.min(minLng, c.lng);
    maxLng = Math.max(maxLng, c.lng);
    minLat = Math.min(minLat, c.lat);
    maxLat = Math.max(maxLat, c.lat);
  }
  return [
    [minLng, minLat],
    [maxLng, maxLat],
  ];
}
