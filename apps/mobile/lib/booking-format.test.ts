import assert from "node:assert/strict";
import { test } from "node:test";
import {
  addDays,
  bookingStatusKeys,
  formatVnd,
  groupByUnit,
  mmss,
  parseQrCells,
  selectionTotal,
  splitBookings,
  stickyPrice,
} from "./booking-format.ts";

const slot = (unit: string, start: string, price: number) =>
  ({
    unit_id: unit,
    unit_name: `Court ${unit}`,
    slot_start: start,
    slot_end: start,
    state: "free",
    price_vnd: price,
  }) as never;

test("groupByUnit keeps one row per unit in server order", () => {
  const g = groupByUnit([slot("a", "1", 1), slot("b", "1", 1), slot("a", "2", 1)]);
  assert.deepEqual(
    g.map((x) => [x.unitId, x.slots.length]),
    [
      ["a", 2],
      ["b", 1],
    ],
  );
  assert.deepEqual(groupByUnit([]), []);
});

test("selectionTotal sums server prices and ignores unknown slots", () => {
  const slots = [slot("a", "1", 50000), slot("a", "2", 70000)];
  assert.equal(
    selectionTotal(slots, [
      { unit_id: "a", start: "1" },
      { unit_id: "a", start: "2" },
      { unit_id: "a", start: "9" },
    ]),
    120000,
  );
});

test("formatVnd, mmss and addDays", () => {
  assert.match(formatVnd(120000), /^120\.000\s₫$/);
  assert.equal(mmss(599_000), "9:59");
  assert.equal(mmss(-5), "0:00");
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addDays("2026-03-01", -1), "2026-02-28");
});

test("splitBookings separates upcoming from past and sorts both", () => {
  const now = new Date("2026-11-28T10:00:00Z");
  const b = (id: string, status: string, start: string, end: string) =>
    ({ id, status, starts_at: start, ends_at: end }) as never;
  const { upcoming, past } = splitBookings(
    [
      b("late", "confirmed", "2026-12-02T10:00:00Z", "2026-12-02T11:00:00Z"),
      b("soon", "held", "2026-11-29T10:00:00Z", "2026-11-29T11:00:00Z"),
      b("old", "completed", "2026-11-01T10:00:00Z", "2026-11-01T11:00:00Z"),
      b("cx", "cancelled", "2026-12-05T10:00:00Z", "2026-12-05T11:00:00Z"),
      b("older", "no_show", "2026-10-01T10:00:00Z", "2026-10-01T11:00:00Z"),
    ],
    now,
  );
  assert.deepEqual(
    upcoming.map((x) => x.id),
    ["soon", "late"],
  );
  assert.deepEqual(
    past.map((x) => x.id),
    ["cx", "old", "older"],
  );
});

test("parseQrCells reads the dark modules of a core QR svg", () => {
  const svg =
    '<svg viewBox="0 0 16 16"><rect/><path d="M4,4l4,0 0,4 -4,0 0,-4z M8,12l4,0 0,4 -4,0 0,-4z" fill="black"/></svg>';
  assert.deepEqual(parseQrCells(svg), {
    size: 4,
    cells: [
      { x: 1, y: 1 },
      { x: 2, y: 3 },
    ],
  });
});

test("bookingStatusKeys skips the payment method while a hold has none (LG-5)", () => {
  assert.deepEqual(
    bookingStatusKeys({ status: "held", payment_method: null, payment_status: "unpaid" } as never),
    ["status.held", "payment.unpaid"],
  );
  assert.deepEqual(
    bookingStatusKeys({
      status: "confirmed",
      payment_method: "cash",
      payment_status: "unpaid",
    } as never),
    ["status.confirmed", "payment.cash", "payment.unpaid"],
  );
});

test("formatVnd is the one price format: vi grouping and the đ sign", () => {
  assert.equal(formatVnd(70000).replace(/\s/g, " "), "70.000 ₫");
  assert.equal(formatVnd(0).replace(/\s/g, " "), "0 ₫");
});

test("stickyPrice follows the selection, else the lowest court price", () => {
  assert.equal(stickyPrice(70000, 0), 70000);
  assert.equal(stickyPrice(70000, 140000), 140000);
  assert.equal(stickyPrice(null, 0), null);
  assert.equal(stickyPrice(null, 90000), 90000);
});
