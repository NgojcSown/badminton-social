import { describe, expect, it } from "vitest";
import {
  bookingErrorFrom,
  buildVietQrPayload,
  calculatePrice,
  canCancelBooking,
  crc16,
  extendSelection,
  vietQrSvg,
  type PriceRule,
} from "./booking";

// Local (UTC+7) day helpers: 2026-12-07 is a Monday, 2026-12-12 a Saturday.
const at = (day: string, hhmm: string) => new Date(`${day}T${hhmm}:00+07:00`);
const MON = "2026-12-07";
const SAT = "2026-12-12";

const rules: PriceRule[] = [
  ...[1, 2, 3, 4, 5].flatMap((dow) => [
    { dow, start_min: 360, end_min: 960, price_vnd: 70_000 },
    { dow, start_min: 960, end_min: 1320, price_vnd: 120_000 },
  ]),
  ...[6, 7].map((dow) => ({ dow, start_min: 360, end_min: 1320, price_vnd: 100_000 })),
];

describe("calculatePrice", () => {
  it("prices a single slot by its band", () => {
    expect(calculatePrice(rules, at(MON, "08:00"), at(MON, "09:00"), 60)?.total).toBe(70_000);
    expect(calculatePrice(rules, at(MON, "18:00"), at(MON, "19:00"), 60)?.total).toBe(120_000);
  });
  it("switches band exactly at the boundary", () => {
    expect(calculatePrice(rules, at(MON, "15:00"), at(MON, "16:00"), 60)?.total).toBe(70_000);
    expect(calculatePrice(rules, at(MON, "16:00"), at(MON, "17:00"), 60)?.total).toBe(120_000);
  });
  it("sums slots across bands", () => {
    const q = calculatePrice(rules, at(MON, "15:00"), at(MON, "18:00"), 60);
    expect(q?.total).toBe(70_000 + 120_000 + 120_000);
    expect(q?.slots.map((s) => s.price)).toEqual([70_000, 120_000, 120_000]);
  });
  it("uses the weekend band on Saturday", () => {
    expect(calculatePrice(rules, at(SAT, "18:00"), at(SAT, "20:00"), 60)?.total).toBe(200_000);
  });
  it("scales the hourly price to the slot length", () => {
    expect(calculatePrice(rules, at(MON, "08:00"), at(MON, "09:30"), 30)?.total).toBe(105_000);
  });
  it("is null when a slot has no band or the range is invalid", () => {
    expect(calculatePrice(rules, at(MON, "21:00"), at(MON, "23:00"), 60)).toBeNull();
    expect(calculatePrice(rules, at(MON, "09:00"), at(MON, "08:00"), 60)).toBeNull();
    expect(calculatePrice(rules, at(MON, "08:00"), at(MON, "08:45"), 60)).toBeNull();
  });
});

describe("bookingErrorFrom", () => {
  it("maps RPC messages to codes", () => {
    expect(bookingErrorFrom({ message: "slot_taken", code: "P0409" })).toBe("slot_taken");
    expect(bookingErrorFrom({ message: "cancel_after_cutoff", code: "P0409" })).toBe(
      "cancel_after_cutoff",
    );
    expect(bookingErrorFrom({ message: "hold_expired" })).toBe("hold_expired");
  });
  it("falls back by SQLSTATE and then to unknown", () => {
    expect(bookingErrorFrom({ code: "23P01", message: "conflicting key value" })).toBe(
      "slot_taken",
    );
    expect(bookingErrorFrom({ code: "42501", message: "nope" })).toBe("not_allowed");
    expect(bookingErrorFrom({ message: "boom" })).toBe("unknown");
    expect(bookingErrorFrom(null)).toBe("unknown");
  });
});

describe("canCancelBooking", () => {
  const now = at(MON, "08:00");
  it("always lets a hold go", () => {
    expect(
      canCancelBooking(
        { status: "held", starts_at: at(MON, "08:30").toISOString(), cancel_cutoff_hours: 6 },
        now,
      ),
    ).toBe(true);
  });
  it("applies the cutoff to confirmed bookings", () => {
    const b = (start: string) => ({
      status: "confirmed",
      starts_at: at(MON, start).toISOString(),
      cancel_cutoff_hours: 6,
    });
    expect(canCancelBooking(b("14:00"), now)).toBe(true);
    expect(canCancelBooking(b("13:59"), now)).toBe(false);
  });
  it("refuses finished bookings", () => {
    expect(
      canCancelBooking(
        { status: "cancelled", starts_at: at(SAT, "08:00").toISOString(), cancel_cutoff_hours: 6 },
        now,
      ),
    ).toBe(false);
  });
});

describe("extendSelection", () => {
  const s = (h: number) => ({
    unit_id: "u1",
    start: at(MON, `${String(h).padStart(2, "0")}:00`).toISOString(),
    end: at(MON, `${String(h + 1).padStart(2, "0")}:00`).toISOString(),
  });
  it("starts, extends and shrinks a contiguous run on one unit", () => {
    let sel = extendSelection([], s(8));
    sel = extendSelection(sel, s(9));
    expect(sel).toHaveLength(2);
    expect(extendSelection(sel, s(9))).toHaveLength(1);
  });
  it("restarts when the slot is not adjacent or on another unit", () => {
    const sel = extendSelection([], s(8));
    expect(extendSelection(sel, s(11))).toEqual([s(11)]);
    expect(extendSelection(sel, { ...s(9), unit_id: "u2" })).toEqual([{ ...s(9), unit_id: "u2" }]);
  });
  it("caps the run at 4 slots", () => {
    let sel = extendSelection([], s(8));
    for (const h of [9, 10, 11, 12]) sel = extendSelection(sel, s(h));
    expect(sel).toEqual([s(12)]);
  });
});

describe("VietQR", () => {
  it("computes CRC-16/CCITT-FALSE", () => {
    expect(crc16("123456789")).toBe("29B1");
  });
  it("builds an EMV payload that ends with a valid CRC", () => {
    const p = buildVietQrPayload({
      bankBin: "970436",
      accountNo: "0011004000000",
      amountVnd: 240_000,
      memo: "BSN AB12CD34",
    });
    expect(p.startsWith("000201010212")).toBe(true);
    expect(p).toContain("5303704");
    expect(p).toContain("5406240000");
    expect(p).toContain("0006970436");
    expect(p).toContain("BSN AB12CD34");
    expect(p.slice(-4)).toBe(crc16(p.slice(0, -4)));
  });
  it("renders an svg locally", () => {
    const svg = vietQrSvg("hello");
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg).toContain("</svg>");
  });
});
