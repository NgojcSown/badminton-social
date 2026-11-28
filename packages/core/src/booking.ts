import type { SupabaseClient } from "@supabase/supabase-js";
import qrcode from "qrcode-generator";
import type { Database } from "./db/types";

type Client = SupabaseClient<Database>;
type Fn = Database["public"]["Functions"];

export const HOLD_MINUTES = 10;
export const MAX_BOOKING_SLOTS = 4;
export const PAYMENT_METHODS = ["cash", "vietqr"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
export const BOOKING_STATUSES = [
  "held",
  "confirmed",
  "cancelled",
  "completed",
  "no_show",
  "blocked",
] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];
/** Slot sizes (minutes) an owner can choose. */
export const SLOT_MINUTES_OPTIONS = [30, 60, 90, 120] as const;
/** Vietnam has no DST; the venue day is always UTC+7. */
export const VN_OFFSET_MINUTES = 7 * 60;
export const DOW_LABELS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;

export type CourtSlot = Fn["court_availability"]["Returns"][number];
export type SlotState = "free" | "taken" | "blocked" | "mine" | "past" | "unavailable";
export type MyBooking = Fn["my_bookings"]["Returns"][number];
export type OwnerBooking = Fn["owner_bookings"]["Returns"][number];
export type PaymentInfo = Fn["booking_payment_info"]["Returns"][number];

// ---------- price (mirrors the DB function `slot_price`; the DB is the source of truth for the amount charged) ----------

export interface PriceRule {
  /** ISO weekday, 1 = Monday .. 7 = Sunday. */
  dow: number;
  start_min: number;
  end_min: number;
  /** VND per hour. */
  price_vnd: number;
}

function vnParts(d: Date): { dow: number; minutes: number } {
  const local = new Date(d.getTime() + VN_OFFSET_MINUTES * 60_000);
  const day = local.getUTCDay();
  return { dow: day === 0 ? 7 : day, minutes: local.getUTCHours() * 60 + local.getUTCMinutes() };
}

export interface PriceQuote {
  total: number;
  slots: { start: string; price: number }[];
}

/** Price of [start, end): each slot is charged by the band its start falls in, scaled to the slot length. Null if any slot has no band. */
export function calculatePrice(
  rules: PriceRule[],
  start: Date,
  end: Date,
  slotMinutes: number,
): PriceQuote | null {
  const span = (end.getTime() - start.getTime()) / 60_000;
  if (!(span > 0) || span % slotMinutes !== 0) return null;
  const slots: PriceQuote["slots"] = [];
  for (let m = 0; m < span; m += slotMinutes) {
    const at = new Date(start.getTime() + m * 60_000);
    const { dow, minutes } = vnParts(at);
    const rule = rules.find((r) => r.dow === dow && minutes >= r.start_min && minutes < r.end_min);
    if (!rule) return null;
    slots.push({ start: at.toISOString(), price: Math.round((rule.price_vnd * slotMinutes) / 60) });
  }
  return { total: slots.reduce((a, s) => a + s.price, 0), slots };
}

// ---------- slot selection (contiguous run on one unit) ----------

export interface SlotRef {
  unit_id: string;
  start: string;
  end: string;
}

/** Click on a free slot: extend the run, shrink it when the last slot is clicked again, or start a new run. */
export function extendSelection(current: SlotRef[], slot: SlotRef): SlotRef[] {
  const last = current[current.length - 1];
  if (!last || last.unit_id !== slot.unit_id) return [slot];
  if (last.start === slot.start) return current.slice(0, -1);
  if (last.end === slot.start && current.length < MAX_BOOKING_SLOTS) return [...current, slot];
  return [slot];
}

export function selectionRange(
  sel: SlotRef[],
): { unit_id: string; start: string; end: string } | null {
  const first = sel[0];
  const last = sel[sel.length - 1];
  return first && last ? { unit_id: first.unit_id, start: first.start, end: last.end } : null;
}

// ---------- errors ----------

export const BOOKING_ERRORS = [
  "slot_taken",
  "in_past",
  "not_open",
  "no_price",
  "too_long",
  "unit_inactive",
  "booking_disabled",
  "too_many_holds",
  "hold_expired",
  "invalid_state",
  "cancel_after_cutoff",
  "rules_overlap",
  "invalid_input",
  "not_found",
  "not_allowed",
  "unknown",
] as const;
export type BookingError = (typeof BOOKING_ERRORS)[number];

/** Translation key (namespace `booking`) for an error code. */
export const bookingErrorKey = (e: BookingError) => `booking:error.${e}` as const;

export function bookingErrorFrom(
  error: { code?: string; message?: string } | null | undefined,
): BookingError {
  if (!error) return "unknown";
  const hit = BOOKING_ERRORS.find((c) => c !== "unknown" && c === error.message);
  if (hit) return hit;
  if (error.code === "23P01") return "slot_taken";
  if (error.code === "42501") return "not_allowed";
  return "unknown";
}

export type BookingResult<T> = { ok: true; value: T } | { ok: false; error: BookingError };

async function call<T>(
  p: PromiseLike<{ data: unknown; error: { code?: string; message?: string } | null }>,
): Promise<BookingResult<T>> {
  const { data, error } = await p;
  return error ? { ok: false, error: bookingErrorFrom(error) } : { ok: true, value: data as T };
}

// ---------- cancel rule ----------

/** Same rule as the DB: a hold can be released any time; a confirmed booking only before `cancel_cutoff_hours` ahead of the start. */
export function canCancelBooking(
  b: { status: string; starts_at: string; cancel_cutoff_hours: number },
  now: Date = new Date(),
): boolean {
  if (b.status === "held") return true;
  if (b.status !== "confirmed") return false;
  return new Date(b.starts_at).getTime() - b.cancel_cutoff_hours * 3_600_000 >= now.getTime();
}

// ---------- player API ----------

/** Local (UTC+7) calendar day `YYYY-MM-DD` of an instant. */
export function vnDay(d: Date = new Date()): string {
  return new Date(d.getTime() + VN_OFFSET_MINUTES * 60_000).toISOString().slice(0, 10);
}

export async function fetchAvailability(
  client: Client,
  courtId: string,
  day: string,
): Promise<CourtSlot[]> {
  const { data } = await client.rpc("court_availability", { p_court: courtId, p_day: day });
  return data ?? [];
}

export const holdBooking = (client: Client, unitId: string, start: string, end: string) =>
  call<string>(client.rpc("book_court", { p_unit: unitId, p_start: start, p_end: end }));
export const confirmBooking = (client: Client, id: string, method: PaymentMethod) =>
  call<null>(client.rpc("confirm_booking", { p_booking: id, p_method: method }));
export const markTransferred = (client: Client, id: string) =>
  call<null>(client.rpc("mark_transferred", { p_booking: id }));
export const cancelBooking = (client: Client, id: string) =>
  call<null>(client.rpc("cancel_booking", { p_booking: id }));

export async function listMyBookings(client: Client): Promise<MyBooking[]> {
  const { data } = await client.rpc("my_bookings");
  return data ?? [];
}

export async function fetchPaymentInfo(client: Client, id: string): Promise<PaymentInfo | null> {
  const { data } = await client.rpc("booking_payment_info", { p_booking: id });
  return data?.[0] ?? null;
}

// ---------- owner API ----------

export const ownerUpdateVenue = (
  client: Client,
  v: {
    courtId: string;
    bookingEnabled: boolean;
    slotMinutes: number;
    cutoffHours: number;
    openingHours: Record<string, { open: string; close: string }>;
  },
) =>
  call<null>(
    client.rpc("owner_update_venue", {
      p_court: v.courtId,
      p_booking_enabled: v.bookingEnabled,
      p_slot_minutes: v.slotMinutes,
      p_cutoff_hours: v.cutoffHours,
      p_opening_hours: v.openingHours,
    }),
  );
export const ownerSaveUnit = (
  client: Client,
  courtId: string,
  unitId: string | null,
  name: string,
  active: boolean,
) =>
  call<string>(
    client.rpc("owner_save_unit", {
      p_court: courtId,
      p_unit: unitId as string,
      p_name: name,
      p_active: active,
    }),
  );

export interface PriceBandInput {
  days: number[];
  start: string;
  end: string;
  price: number;
}
export const ownerSetPriceRules = (client: Client, courtId: string, bands: PriceBandInput[]) =>
  call<null>(
    client.rpc("owner_set_price_rules", {
      p_court: courtId,
      p_rules: bands as unknown as Fn["owner_set_price_rules"]["Args"]["p_rules"],
    }),
  );
export const ownerSetPaymentAccount = (
  client: Client,
  courtId: string,
  bin: string,
  accountNo: string,
  name: string,
) =>
  call<null>(
    client.rpc("owner_set_payment_account", {
      p_court: courtId,
      p_bank_bin: bin,
      p_account_no: accountNo,
      p_account_name: name,
    }),
  );
export const ownerConfirmPayment = (client: Client, id: string) =>
  call<null>(client.rpc("owner_confirm_payment", { p_booking: id }));
export const ownerCancelBooking = (client: Client, id: string) =>
  call<null>(client.rpc("owner_cancel_booking", { p_booking: id }));
export const ownerMarkBooking = (client: Client, id: string, status: "completed" | "no_show") =>
  call<null>(client.rpc("owner_mark_booking", { p_booking: id, p_status: status }));
export const ownerBlockSlot = (
  client: Client,
  unitId: string,
  start: string,
  end: string,
  note?: string,
) =>
  call<string>(
    client.rpc("owner_block_slot", {
      p_unit: unitId,
      p_start: start,
      p_end: end,
      p_note: note ?? "",
    }),
  );

export async function listOwnerBookings(
  client: Client,
  courtId: string,
  from: string,
  to: string,
): Promise<OwnerBooking[]> {
  const { data } = await client.rpc("owner_bookings", { p_court: courtId, p_from: from, p_to: to });
  return data ?? [];
}

// ---------- VietQR mock (built locally, no network) ----------

/** CRC-16/CCITT-FALSE (poly 0x1021, init 0xFFFF) as 4 upper-case hex chars, as EMVCo QR requires. */
export function crc16(text: string): string {
  let crc = 0xffff;
  for (let i = 0; i < text.length; i++) {
    crc ^= text.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++)
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

const tlv = (id: string, value: string) => `${id}${String(value.length).padStart(2, "0")}${value}`;

/** Payload of a VietQR (NAPAS 247 account transfer) QR. Sample data only: nothing is sent anywhere. */
export function buildVietQrPayload(o: {
  bankBin: string;
  accountNo: string;
  amountVnd: number;
  memo: string;
}): string {
  const account =
    tlv("00", "A000000727") +
    tlv("01", tlv("00", o.bankBin) + tlv("01", o.accountNo)) +
    tlv("02", "QRIBFTTA");
  const body =
    tlv("00", "01") +
    tlv("01", "12") +
    tlv("38", account) +
    tlv("53", "704") +
    tlv("54", String(Math.round(o.amountVnd))) +
    tlv("58", "VN") +
    tlv("62", tlv("08", o.memo.slice(0, 25))) +
    "6304";
  return body + crc16(body);
}

/** SVG markup of the QR for `payload`, rendered locally (render with dangerouslySetInnerHTML or react-native-svg). */
export function vietQrSvg(payload: string, cellSize = 4): string {
  const qr = qrcode(0, "M");
  qr.addData(payload);
  qr.make();
  return qr.createSvgTag({ cellSize, margin: 2, scalable: true });
}
