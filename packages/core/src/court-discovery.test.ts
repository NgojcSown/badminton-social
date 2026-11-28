import { describe, expect, it } from "vitest";
import {
  courtBounds,
  filterCourts,
  isOpenNow,
  resolveMapConfig,
  telUrl,
  zaloUrl,
  OSM_TILE_URL,
} from "./court-discovery";
import { validateReview, validateSubmission } from "./court-reviews";
import type { CourtRow } from "./courts";

const hours = { mon: { open: "05:30", close: "22:00" }, tue: null };
// 2026-11-30 is a Monday. 10:00 UTC = 17:00 Vietnam (UTC+7).
const monAfternoon = new Date("2026-11-30T10:00:00Z");
const monLateNight = new Date("2026-11-30T16:30:00Z"); // 23:30 VN
const tueNoon = new Date("2026-12-01T05:00:00Z"); // 12:00 VN Tuesday

function court(over: Partial<CourtRow>): CourtRow {
  return {
    id: "1",
    name: "Sân Đống Đa",
    address: "1 Phố Huế",
    province_code: "01",
    district_code: "005",
    lat: 21,
    lng: 105,
    opening_hours: hours,
    price_min_vnd: 60000,
    price_max_vnd: 100000,
    ...over,
  } as CourtRow;
}

describe("isOpenNow", () => {
  it("uses Vietnam time and the day's interval", () => {
    expect(isOpenNow(hours, monAfternoon)).toBe(true);
    expect(isOpenNow(hours, monLateNight)).toBe(false);
    expect(isOpenNow(hours, tueNoon)).toBe(false);
    expect(isOpenNow({}, monAfternoon)).toBe(false);
  });
});

describe("filterCourts", () => {
  const list = [
    court({ id: "a" }),
    court({ id: "b", name: "Hoa Binh", district_code: "007", price_min_vnd: 150000 }),
    court({ id: "c", province_code: "79", opening_hours: {} }),
  ];
  it("filters by district, price, open-now and text", () => {
    expect(filterCourts(list, { districtCode: "007" }).map((c) => c.id)).toEqual(["b"]);
    expect(filterCourts(list, { maxPriceVnd: 100000 }, monAfternoon).map((c) => c.id)).toEqual([
      "a",
      "c",
    ]);
    expect(filterCourts(list, { openNow: true }, monAfternoon).map((c) => c.id)).toEqual([
      "a",
      "b",
    ]);
    expect(filterCourts(list, { query: "dong da" }).map((c) => c.id)).toEqual(["a", "c"]);
    expect(filterCourts(list, { provinceCode: "79" }).map((c) => c.id)).toEqual(["c"]);
  });
});

describe("contact links", () => {
  it("builds tel: and Zalo links", () => {
    expect(telUrl("0901 234 567")).toBe("tel:0901234567");
    expect(telUrl("n/a")).toBeNull();
    expect(zaloUrl("+84 901 234 567")).toBe("https://zalo.me/0901234567");
    expect(zaloUrl("0901234567")).toBe("https://zalo.me/0901234567");
    expect(zaloUrl(null)).toBeNull();
  });
});

describe("map config", () => {
  it("defaults to keyless OSM and accepts an override", () => {
    const d = resolveMapConfig({});
    expect(d.tileUrl).toBe(OSM_TILE_URL);
    expect(d.attribution).toContain("OpenStreetMap");
    expect(resolveMapConfig({ tileUrl: "https://t.example/{z}/{x}/{y}.png" }).tileUrl).toContain(
      "example",
    );
  });
  it("computes bounds", () => {
    expect(courtBounds([])).toBeNull();
    expect(
      courtBounds([
        { lat: 1, lng: 2 },
        { lat: 3, lng: 1 },
      ]),
    ).toEqual([
      [1, 1],
      [2, 3],
    ]);
  });
});

describe("review / submission validation", () => {
  it("validates", () => {
    expect(validateReview({ rating: 5, body: "ok", photos: [] })).toBeNull();
    expect(validateReview({ rating: 0, body: "", photos: [] })).toBe("rating");
    expect(validateReview({ rating: 3, body: "", photos: ["a", "b", "c", "d"] })).toBe("photos");
    const base = {
      name: "A",
      address: "B",
      province_code: "01",
      district_code: "005",
      lat: null,
      lng: null,
      phone: null,
      zalo: null,
      notes: null,
    };
    expect(validateSubmission(base)).toEqual([]);
    expect(validateSubmission({ ...base, name: " ", lat: 1 })).toEqual(["name", "coordinates"]);
  });
});
