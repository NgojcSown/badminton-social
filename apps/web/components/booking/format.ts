import type { T } from "../clubs/shared";

export { formatVnd } from "../clubs/shared";

/** Booking surfaces: solid card tokens (the sticky summary is the only glass element). */
export const cardClass =
  "flex flex-col gap-2 rounded-card border border-border bg-card p-4 shadow-e1";
export const selectClass = "min-h-touch rounded-input border border-control bg-card px-3 text-body";

const tz = "Asia/Ho_Chi_Minh";

export function hhmm(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: tz,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(iso));
}

export function dayLabel(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-GB", {
    timeZone: tz,
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(iso));
}

export function rangeLabel(startIso: string, endIso: string, locale: string): string {
  return `${dayLabel(startIso, locale)} ${hhmm(startIso)}–${hhmm(endIso)}`;
}

export const mmss = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

export type { T };
