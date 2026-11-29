import { describe, expect, it, vi } from "vitest";
import {
  getDiscoverable,
  inviteActions,
  inviteErrorFrom,
  validateFilters,
  validateSlot,
} from "./partners";

describe("partner filters", () => {
  it("accepts sane filters", () => {
    expect(validateFilters({ maxKm: 10, minLevel: 3, maxLevel: 5 })).toBeNull();
    expect(validateFilters({ maxKm: 10, weekday: 2, from: "18:00", to: "20:00" })).toBeNull();
  });
  it("rejects bad radius, inverted level range and inverted time window", () => {
    expect(validateFilters({ maxKm: 0 })).toBe("radius");
    expect(validateFilters({ maxKm: 101 })).toBe("radius");
    expect(validateFilters({ maxKm: 5, minLevel: 6, maxLevel: 2 })).toBe("level");
    expect(validateFilters({ maxKm: 5, weekday: 1, from: "20:00", to: "18:00" })).toBe("time");
    expect(validateFilters({ maxKm: 5, weekday: 1, from: "25:00" })).toBe("time");
  });
});

describe("availability slot", () => {
  it("needs end after start", () => {
    expect(validateSlot({ weekday: 1, start: "18:00", end: "20:00" })).toBeNull();
    expect(validateSlot({ weekday: 1, start: "20:00", end: "20:00" })).toBe("time");
    expect(validateSlot({ weekday: 1, start: "7:00", end: "9:00" })).toBe("time");
  });
});

describe("invites", () => {
  const base = { sender_id: "s", recipient_id: "r" };
  it("recipient may accept/decline, sender may cancel, nobody after the invite is settled", () => {
    expect(inviteActions({ ...base, status: "pending" }, "r")).toEqual(["accepted", "declined"]);
    expect(inviteActions({ ...base, status: "pending" }, "s")).toEqual(["cancelled"]);
    expect(inviteActions({ ...base, status: "accepted" }, "r")).toEqual([]);
    expect(inviteActions({ ...base, status: "pending" }, "x")).toEqual([]);
  });
  it("maps database error codes", () => {
    expect(inviteErrorFrom("P0429")).toBe("rate_limit");
    expect(inviteErrorFrom("23505")).toBe("duplicate");
    expect(inviteErrorFrom("42501")).toBe("not_allowed");
    expect(inviteErrorFrom(undefined)).toBe("unknown");
  });
});

describe("discoverable switch", () => {
  const client = (result: { data: unknown; error: unknown }) =>
    ({ rpc: vi.fn().mockResolvedValue(result) }) as unknown as Parameters<
      typeof getDiscoverable
    >[0] & {
      rpc: ReturnType<typeof vi.fn>;
    };
  it("reads the caller's own flag through the rpc, not the profiles table", async () => {
    const c = client({ data: false, error: null });
    expect(await getDiscoverable(c)).toBe(false);
    expect(c.rpc).toHaveBeenCalledWith("get_my_discoverable");
  });
  it("returns null when the flag cannot be read", async () => {
    expect(await getDiscoverable(client({ data: null, error: { code: "42501" } }))).toBeNull();
    expect(await getDiscoverable(client({ data: null, error: null }))).toBeNull();
  });
});
