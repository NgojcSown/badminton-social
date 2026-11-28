import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  fetchCityRank,
  fetchLeaderboard,
  formatDelta,
  isProvisional,
  levelBandRange,
  ratingTrend,
} from "./ratings";

const client = (rows: unknown) =>
  ({ rpc: vi.fn().mockResolvedValue({ data: rows, error: null }) }) as unknown as SupabaseClient & {
    rpc: ReturnType<typeof vi.fn>;
  };

describe("ratings queries", () => {
  it("maps bands to level ranges and passes them to the leaderboard rpc", async () => {
    expect(levelBandRange("intermediate")).toEqual({ min: 3, max: 4 });
    const c = client([]);
    await fetchLeaderboard(c as never, { province: "01", discipline: "doubles", band: "advanced" });
    expect(c.rpc).toHaveBeenCalledWith("rating_leaderboard", {
      p_province: "01",
      p_discipline: "doubles",
      p_level_min: 5,
      p_level_max: 7,
      p_limit: 20,
      p_offset: 0,
    });
  });
  it("provisional under 5 matches", () => {
    expect(isProvisional(4)).toBe(true);
    expect(isProvisional(5)).toBe(false);
  });
  it("city rank is null while provisional", async () => {
    const c = client([
      { discipline: "singles", city_rank: null, city_total: 19 },
      { discipline: "doubles", city_rank: 3, city_total: 19 },
    ]);
    expect(await fetchCityRank(c as never, "u", "singles")).toBeNull();
    expect(await fetchCityRank(c as never, "u", "doubles")).toEqual({ rank: 3, total: 19 });
  });
});

describe("rating text helpers", () => {
  it("formats deltas with an explicit sign", () => {
    expect(formatDelta(12)).toBe("+12");
    expect(formatDelta(-8)).toBe("-8");
    expect(formatDelta(0)).toBe("+0");
  });
  it("summarises current, peak and change", () => {
    expect(ratingTrend([{ rating: 1737 }, { rating: 1860 }, { rating: 1835 }])).toEqual({
      current: 1835,
      peak: 1860,
      delta: 98,
      count: 3,
    });
  });
  it("has no trend under 2 points", () => {
    expect(ratingTrend([])).toBeNull();
    expect(ratingTrend([{ rating: 1500 }])).toBeNull();
  });
});
