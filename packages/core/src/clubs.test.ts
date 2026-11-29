import { describe, expect, it } from "vitest";
import {
  canCancelNow,
  canResolveMatch,
  costPerPerson,
  isValidGame,
  memberActions,
  sessionAction,
  validateClub,
  validateMatch,
  validateSession,
  type SessionMatch,
} from "./clubs";

describe("costPerPerson", () => {
  it("rounds up to 1,000 VND deterministically", () => {
    expect(costPerPerson(600_000, 4)).toBe(150_000);
    expect(costPerPerson(500_000, 3)).toBe(167_000);
    expect(costPerPerson(100_000, 6)).toBe(17_000);
    expect(costPerPerson(0, 4)).toBe(0);
    expect(costPerPerson(300_000, 0)).toBe(300_000);
  });
});

describe("isValidGame", () => {
  it("accepts finished games only", () => {
    expect(isValidGame(21, 19)).toBe(true);
    expect(isValidGame(22, 20)).toBe(true);
    expect(isValidGame(30, 29)).toBe(true);
    expect(isValidGame(21, 20)).toBe(false);
    expect(isValidGame(21, 22)).toBe(false);
    expect(isValidGame(25, 21)).toBe(false);
    expect(isValidGame(20, 18)).toBe(false);
    expect(isValidGame(21, 21)).toBe(false);
  });
});

describe("validateMatch", () => {
  const g = [{ a: 21, b: 10 }];
  it("needs equal sides without overlap", () => {
    expect(validateMatch(["a"], ["b"], g)).toBeNull();
    expect(validateMatch(["a", "b"], ["c"], g)).toBe("players");
    expect(validateMatch(["a"], ["a"], g)).toBe("players");
    expect(validateMatch(["a"], ["b"], [])).toBe("games");
    expect(validateMatch(["a"], ["b"], [{ a: 21, b: 21 }])).toBe("score");
  });
});

describe("validateClub / validateSession", () => {
  it("validates clubs", () => {
    expect(
      validateClub({ name: " x ", provinceCode: "01", districtCode: "005", joinPolicy: "public" }),
    ).toBe("name");
    expect(
      validateClub({ name: "Smash", provinceCode: "01", districtCode: "", joinPolicy: "public" }),
    ).toBe("district");
    expect(
      validateClub({
        name: "Smash",
        provinceCode: "01",
        districtCode: "005",
        joinPolicy: "approval",
      }),
    ).toBeNull();
  });
  const now = Date.parse("2026-12-01T00:00:00Z");
  const base = {
    courtId: "c",
    startsAt: "2026-12-02T10:00:00Z",
    endsAt: "2026-12-02T12:00:00Z",
    maxSlots: 4,
    totalCostVnd: 200_000,
    visibility: "public" as const,
  };
  it("validates sessions", () => {
    expect(validateSession(base, now)).toBeNull();
    expect(validateSession({ ...base, startsAt: "2026-11-30T10:00:00Z" }, now)).toBe("time");
    expect(validateSession({ ...base, maxSlots: 1 }, now)).toBe("slots");
    expect(validateSession({ ...base, minLevel: 5, maxLevel: 3 }, now)).toBe("level");
    expect(validateSession({ ...base, visibility: "club" }, now)).toBe("visibility");
  });
});

describe("session helpers", () => {
  const now = Date.parse("2026-12-01T00:00:00Z");
  it("picks the action", () => {
    const s = {
      status: "open" as const,
      starts_at: "2026-12-02T00:00:00Z",
      my_status: null,
      joined_count: 4,
      max_slots: 4,
    };
    expect(sessionAction(s, now)).toBe("join_waitlist");
    expect(sessionAction({ ...s, joined_count: 3 }, now)).toBe("join");
    expect(sessionAction({ ...s, my_status: "joined" }, now)).toBe("leave");
    expect(sessionAction({ ...s, status: "cancelled" }, now)).toBe("closed");
  });
  it("offers no leave button once the host cancelled the session", () => {
    const s = {
      status: "cancelled" as const,
      starts_at: "2026-12-02T00:00:00Z",
      joined_count: 4,
      max_slots: 4,
    };
    expect(sessionAction({ ...s, my_status: "joined" }, now)).toBe("closed");
    expect(sessionAction({ ...s, my_status: "waitlist" }, now)).toBe("closed");
  });
  it("honours the cancel cutoff", () => {
    const s = {
      starts_at: "2026-12-01T01:00:00Z",
      cancel_cutoff_minutes: 120,
      my_status: "joined" as const,
    };
    expect(canCancelNow(s, now)).toBe(false);
    expect(canCancelNow({ ...s, my_status: "waitlist" }, now)).toBe(true);
    expect(canCancelNow({ ...s, starts_at: "2026-12-01T05:00:00Z" }, now)).toBe(true);
  });
});

describe("club + match permissions", () => {
  it("limits member actions by role", () => {
    expect(memberActions({ role: "member" }, { role: "member", status: "active" })).toEqual([]);
    expect(memberActions({ role: "admin" }, { role: "member", status: "pending" })).toEqual([
      "approve",
      "reject",
    ]);
    expect(memberActions({ role: "admin" }, { role: "admin", status: "active" })).toEqual([]);
    expect(memberActions({ role: "owner" }, { role: "admin", status: "active" })).toContain(
      "make_owner",
    );
  });
  it("only opponents of the recorder resolve a match", () => {
    const m: SessionMatch = {
      id: "m",
      session_id: "s",
      recorded_by: "u1",
      status: "pending",
      created_at: "",
      players: [
        { user_id: "u1", side: "a", display_name: null },
        { user_id: "u2", side: "b", display_name: null },
      ],
      games: [],
    };
    expect(canResolveMatch(m, "u2")).toBe(true);
    expect(canResolveMatch(m, "u1")).toBe(false);
    expect(canResolveMatch({ ...m, status: "confirmed" }, "u2")).toBe(false);
  });
});
