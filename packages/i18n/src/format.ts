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

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 365 * 24 * 3600],
  ["month", 30 * 24 * 3600],
  ["week", 7 * 24 * 3600],
  ["day", 24 * 3600],
  ["hour", 3600],
  ["minute", 60],
  ["second", 1],
];

export function formatRelative(
  date: DateInput,
  locale: Locale,
  now: DateInput = Date.now(),
): string {
  const diffSec = Math.round((toDate(date).getTime() - toDate(now).getTime()) / 1000);
  const rtf = new Intl.RelativeTimeFormat(BCP47[locale], { numeric: "auto" });
  const abs = Math.abs(diffSec);
  const [unit, size] = UNITS.find(([, s]) => abs >= s) ?? ["second", 1];
  return rtf.format(Math.trunc(diffSec / size), unit);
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
