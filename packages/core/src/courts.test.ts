import { describe, expect, it } from "vitest";
import { validateCourtInput, type CourtInput } from "./courts";

const valid: CourtInput = {
  name: "Sân A",
  address: "1 Đường B",
  province_code: "01",
  district_code: "005",
  lat: 21.03,
  lng: 105.79,
  opening_hours: { mon: { open: "05:30", close: "22:00" }, tue: null },
  price_min_vnd: 60000,
  price_max_vnd: 100000,
  phone: null,
  zalo: null,
  court_count: 4,
};

describe("validateCourtInput", () => {
  it("accepts a valid court", () => {
    expect(validateCourtInput(valid)).toEqual({});
  });
  it("flags each invalid field", () => {
    const errors = validateCourtInput({
      ...valid,
      name: " ",
      lat: 200,
      court_count: 0,
      price_min_vnd: 100,
      price_max_vnd: 50,
      opening_hours: { mon: { open: "23:00", close: "06:00" } },
    });
    expect(Object.keys(errors).sort()).toEqual(
      ["court_count", "lat", "name", "opening_hours", "price_max_vnd"].sort(),
    );
  });
});
