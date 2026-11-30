import type { CourtSlot, MyBooking } from "@bsn/core";

const tz = "Asia/Ho_Chi_Minh";

export interface UnitGroup {
  unitId: string;
  name: string;
  slots: CourtSlot[];
}

/** Group the flat availability rows into one row of slots per court unit, keeping server order. */
export function groupByUnit(slots: CourtSlot[]): UnitGroup[] {
  const map = new Map<string, UnitGroup>();
  for (const s of slots) {
    const g = map.get(s.unit_id) ?? { unitId: s.unit_id, name: s.unit_name, slots: [] };
    g.slots.push(s);
    map.set(s.unit_id, g);
  }
  return [...map.values()];
}

/** Sum of the server-quoted slot prices for the selected slots (the app never prices a slot itself). */
export function selectionTotal(
  slots: CourtSlot[],
  sel: { unit_id: string; start: string }[],
): number {
  return sel.reduce(
    (sum, r) =>
      sum +
      (slots.find((s) => s.unit_id === r.unit_id && s.slot_start === r.start)?.price_vnd ?? 0),
    0,
  );
}

export function formatVnd(amount: number): string {
  return `${new Intl.NumberFormat("vi-VN").format(amount)} ₫`;
}

/** Price shown in the court's sticky bar: the selected slots' total once there is one, else the lowest court price. */
export function stickyPrice(lowest: number | null, selected: number): number | null {
  return selected > 0 ? selected : lowest;
}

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

export function mmss(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Shift a `YYYY-MM-DD` day by `delta` days. */
export function addDays(day: string, delta: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

/** Split into upcoming (soonest first) and past (latest first). Cancelled and ended bookings are past. */
export function splitBookings(
  rows: MyBooking[],
  now: Date = new Date(),
): { upcoming: MyBooking[]; past: MyBooking[] } {
  const live = (b: MyBooking) =>
    (b.status === "held" || b.status === "confirmed") && new Date(b.ends_at) > now;
  return {
    upcoming: rows.filter(live).sort((a, b) => a.starts_at.localeCompare(b.starts_at)),
    past: rows.filter((b) => !live(b)).sort((a, b) => b.starts_at.localeCompare(a.starts_at)),
  };
}

/** i18n keys for the card's status line; a hold has no payment method yet, so it is left out (as on web). */
export function bookingStatusKeys(
  b: Pick<MyBooking, "status" | "payment_status"> & { payment_method: string | null },
): string[] {
  return [
    `status.${b.status}`,
    ...(b.payment_method ? [`payment.${b.payment_method}`] : []),
    `payment.${b.payment_status}`,
  ];
}

export interface QrCells {
  size: number;
  cells: { x: number; y: number }[];
}

/** Dark modules of the SVG built by core's `vietQrSvg`, so the QR renders with plain Views (no SVG dependency). */
export function parseQrCells(svg: string, cellSize = 4): QrCells {
  const size = Number(/viewBox="0 0 (\d+) \d+"/.exec(svg)?.[1] ?? 0) / cellSize;
  const cells: QrCells["cells"] = [];
  const path = /<path d="([^"]*)"/.exec(svg)?.[1] ?? "";
  for (const m of path.matchAll(/M(\d+),(\d+)l/g)) {
    cells.push({ x: Number(m[1]) / cellSize, y: Number(m[2]) / cellSize });
  }
  return { size, cells };
}
