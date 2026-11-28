import { TIME_ZONE, type Locale } from "./config";

const BCP47: Record<Locale, string> = { vi: "vi-VN", en: "en-US" };
type DateInput = Date | number | string;
const toDate = (d: DateInput) => (d instanceof Date ? d : new Date(d));

export function formatDate(date: DateInput, locale: Locale): string {
  return new Intl.DateTimeFormat(BCP47[locale], {
    dateStyle: "medium",
    timeZone: TIME_ZONE,
  }).format(toDate(date));
}

export function formatDateTime(date: DateInput, locale: Locale): string {
  return new Intl.DateTimeFormat(BCP47[locale], {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: TIME_ZONE,
  }).format(toDate(date));
}

type RelUnit = "year" | "month" | "week" | "day" | "hour" | "minute" | "second";

const UNITS: [RelUnit, number][] = [
  ["year", 365 * 24 * 3600],
  ["month", 30 * 24 * 3600],
  ["week", 7 * 24 * 3600],
  ["day", 24 * 3600],
  ["hour", 3600],
  ["minute", 60],
  ["second", 1],
];

/**
 * Fallback catalogue for engines without `Intl.RelativeTimeFormat` (Hermes in Expo Go).
 * Mirrors `numeric: "auto"` output of the native API for vi-VN / en-US.
 */
const REL_FALLBACK: Record<
  Locale,
  {
    past: (n: number, unit: string) => string;
    future: (n: number, unit: string) => string;
    unit: Record<RelUnit, (n: number) => string>;
    special: Partial<Record<RelUnit, Record<string, string>>>;
  }
> = {
  vi: {
    past: (n, u) => `${n} ${u} trước`,
    future: (n, u) => `sau ${n} ${u} nữa`,
    unit: {
      year: () => "năm",
      month: () => "tháng",
      week: () => "tuần",
      day: () => "ngày",
      hour: () => "giờ",
      minute: () => "phút",
      second: () => "giây",
    },
    special: {
      second: { "0": "bây giờ" },
      minute: { "0": "phút này" },
      hour: { "0": "giờ này" },
      day: { "-2": "hôm kia", "-1": "hôm qua", "0": "hôm nay", "1": "ngày mai", "2": "ngày kia" },
      week: { "-1": "tuần trước", "0": "tuần này", "1": "tuần sau" },
      month: { "-1": "tháng trước", "0": "tháng này", "1": "tháng sau" },
      year: { "-1": "năm ngoái", "0": "năm nay", "1": "năm sau" },
    },
  },
  en: {
    past: (n, u) => `${n} ${u} ago`,
    future: (n, u) => `in ${n} ${u}`,
    unit: {
      year: (n) => (n === 1 ? "year" : "years"),
      month: (n) => (n === 1 ? "month" : "months"),
      week: (n) => (n === 1 ? "week" : "weeks"),
      day: (n) => (n === 1 ? "day" : "days"),
      hour: (n) => (n === 1 ? "hour" : "hours"),
      minute: (n) => (n === 1 ? "minute" : "minutes"),
      second: (n) => (n === 1 ? "second" : "seconds"),
    },
    special: {
      second: { "0": "now" },
      minute: { "0": "this minute" },
      hour: { "0": "this hour" },
      day: { "-1": "yesterday", "0": "today", "1": "tomorrow" },
      week: { "-1": "last week", "0": "this week", "1": "next week" },
      month: { "-1": "last month", "0": "this month", "1": "next month" },
      year: { "-1": "last year", "0": "this year", "1": "next year" },
    },
  },
};

function relativeFallback(value: number, unit: RelUnit, locale: Locale): string {
  const c = REL_FALLBACK[locale];
  const special = c.special[unit]?.[String(value === 0 ? 0 : value)];
  if (special) return special;
  const n = Math.abs(value);
  const label = c.unit[unit](n);
  return value < 0 ? c.past(n, label) : c.future(n, label);
}

export function formatRelative(
  date: DateInput,
  locale: Locale,
  now: DateInput = Date.now(),
): string {
  const diffSec = Math.round((toDate(date).getTime() - toDate(now).getTime()) / 1000);
  const abs = Math.abs(diffSec);
  const [unit, size] = UNITS.find(([, s]) => abs >= s) ?? ["second", 1];
  const value = Math.trunc(diffSec / size);
  // Hermes (Expo Go) has no Intl.RelativeTimeFormat.
  if (typeof Intl === "undefined" || typeof Intl.RelativeTimeFormat !== "function") {
    return relativeFallback(value, unit, locale);
  }
  return new Intl.RelativeTimeFormat(BCP47[locale], { numeric: "auto" }).format(value, unit);
}

export function formatNumber(
  value: number,
  locale: Locale,
  options?: Intl.NumberFormatOptions,
): string {
  return new Intl.NumberFormat(BCP47[locale], options).format(value);
}

/** vi: `150.000 ₫`; en: `₫150,000` (en-US currency layout). */
export function formatCurrencyVND(amount: number, locale: Locale): string {
  return new Intl.NumberFormat(BCP47[locale], {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(amount);
}
