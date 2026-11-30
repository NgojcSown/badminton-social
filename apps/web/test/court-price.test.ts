import { describe, expect, it } from "vitest";
import { priceFrom } from "../components/courts/format";

describe("priceFrom", () => {
  it("returns the cheapest hourly price, formatted for the locale, and whether it is a range", () => {
    expect(priceFrom({ price_min_vnd: 120000, price_max_vnd: 150000 }, "vi")).toEqual({
      amount: "120.000",
      range: true,
    });
    expect(priceFrom({ price_min_vnd: 70000, price_max_vnd: 70000 }, "en")).toEqual({
      amount: "70,000",
      range: false,
    });
  });

  it("falls back to whichever bound is set, and is null when the court has no price", () => {
    expect(priceFrom({ price_min_vnd: null, price_max_vnd: 90000 }, "vi")).toEqual({
      amount: "90.000",
      range: false,
    });
    expect(priceFrom({ price_min_vnd: null, price_max_vnd: null }, "vi")).toBeNull();
  });
});
