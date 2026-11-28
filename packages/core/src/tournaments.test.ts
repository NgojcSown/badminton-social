import { describe, expect, it } from "vitest";
import {
  matchAction,
  tournamentErrorFrom,
  validateTournament,
  validateTournamentGames,
  type TournamentEntry,
  type TournamentInput,
  type TournamentMatch,
} from "./tournaments";

describe("validateTournamentGames", () => {
  it("accepts decided best-of-3 results", () => {
    expect(
      validateTournamentGames([
        { a: 21, b: 15 },
        { a: 21, b: 19 },
      ]),
    ).toBeNull();
    expect(
      validateTournamentGames([
        { a: 21, b: 15 },
        { a: 19, b: 21 },
        { a: 30, b: 29 },
      ]),
    ).toBeNull();
  });
  it("rejects invalid scores", () => {
    expect(
      validateTournamentGames([
        { a: 21, b: 20 },
        { a: 21, b: 10 },
      ]),
    ).toBe("score");
    expect(
      validateTournamentGames([
        { a: 31, b: 29 },
        { a: 21, b: 10 },
      ]),
    ).toBe("score");
    expect(
      validateTournamentGames([
        { a: 21, b: 21 },
        { a: 21, b: 10 },
      ]),
    ).toBe("score");
  });
  it("rejects wrong game counts and undecided or over-long matches", () => {
    expect(validateTournamentGames([{ a: 21, b: 10 }])).toBe("count");
    expect(
      validateTournamentGames([
        { a: 21, b: 10 },
        { a: 15, b: 21 },
      ]),
    ).toBe("undecided");
    expect(
      validateTournamentGames([
        { a: 21, b: 10 },
        { a: 21, b: 12 },
        { a: 21, b: 9 },
      ]),
    ).toBe("decided");
    expect(validateTournamentGames([])).toBe("count");
  });
});

describe("validateTournament", () => {
  const ok: TournamentInput = {
    name: "Cup",
    provinceCode: "01",
    districtCode: "005",
    startsOn: "2026-12-10",
    endsOn: "2026-12-11",
    format: "singles",
    bracketType: "groups_knockout",
    levelMin: 1,
    levelMax: 7,
    maxEntries: 16,
  };
  it("checks each field", () => {
    expect(validateTournament(ok)).toBeNull();
    expect(validateTournament({ ...ok, name: "x" })).toBe("name");
    expect(validateTournament({ ...ok, districtCode: "" })).toBe("district");
    expect(validateTournament({ ...ok, endsOn: "2026-12-09" })).toBe("dates");
    expect(validateTournament({ ...ok, levelMin: 5, levelMax: 3 })).toBe("level");
    expect(validateTournament({ ...ok, maxEntries: 3 })).toBe("entries");
    expect(validateTournament({ ...ok, maxEntries: 65 })).toBe("entries");
  });
});

describe("tournamentErrorFrom", () => {
  it("maps SQLSTATE codes", () => {
    expect(tournamentErrorFrom("22023")).toBe("validation");
    expect(tournamentErrorFrom("23514")).toBe("state");
    expect(tournamentErrorFrom("42501")).toBe("not_allowed");
    expect(tournamentErrorFrom("P0429")).toBe("full");
    expect(tournamentErrorFrom("23505")).toBe("duplicate");
    expect(tournamentErrorFrom(undefined)).toBe("unknown");
  });
});

describe("matchAction", () => {
  const entry = (id: string, p1: string, p2: string | null = null): TournamentEntry => ({
    id,
    tournament_id: "t",
    status: "approved",
    seed: 1,
    group_no: null,
    player1_id: p1,
    player2_id: p2,
    player1_name: p1,
    player2_name: p2,
  });
  const entries = new Map([
    ["ea", entry("ea", "u1", "u2")],
    ["eb", entry("eb", "u3", "u4")],
  ]);
  const match = (over: Partial<TournamentMatch>): TournamentMatch => ({
    id: "m",
    tournament_id: "t",
    stage: "knockout",
    group_no: null,
    round: 1,
    match_no: 1,
    entry_a: "ea",
    entry_b: "eb",
    src_a: null,
    src_b: null,
    court_label: null,
    scheduled_at: null,
    status: "scheduled",
    entered_by: null,
    winner_entry_id: null,
    games: [],
    ...over,
  });
  it("lets players of either team enter a scheduled match, and nobody else", () => {
    expect(matchAction(match({}), entries, "u1", false, "in_progress")).toBe("enter");
    expect(matchAction(match({}), entries, "u4", false, "in_progress")).toBe("enter");
    expect(matchAction(match({}), entries, "other", false, "in_progress")).toBeNull();
    expect(matchAction(match({}), entries, "org", true, "in_progress")).toBeNull();
  });
  it("asks the opponent team to confirm, including the partner of the entering player", () => {
    const m = match({ status: "awaiting_confirmation", entered_by: "u1" });
    expect(matchAction(m, entries, "u3", false, "in_progress")).toBe("confirm");
    expect(matchAction(m, entries, "u4", false, "in_progress")).toBe("confirm");
    expect(matchAction(m, entries, "u1", false, "in_progress")).toBe("enter");
    expect(matchAction(m, entries, "u2", false, "in_progress")).toBe("wait");
  });
  it("sends disputes to the organiser and locks finished tournaments", () => {
    const m = match({ status: "disputed", entered_by: "u1" });
    expect(matchAction(m, entries, "org", true, "in_progress")).toBe("resolve");
    expect(matchAction(m, entries, "u3", false, "in_progress")).toBeNull();
    expect(matchAction(match({}), entries, "u1", false, "finished")).toBeNull();
  });
});
