import { describe, expect, it } from "vitest";
import { glickoUpdate, replayMatches, type RatedMatch } from "./glicko2";

describe("glickoUpdate", () => {
  it("reproduces Glickman's worked example within 1 rating point", () => {
    const out = glickoUpdate({ rating: 1500, rd: 200, volatility: 0.06 }, [
      { rating: 1400, rd: 30, score: 1 },
      { rating: 1550, rd: 100, score: 0 },
      { rating: 1700, rd: 300, score: 0 },
    ]);
    expect(Math.abs(out.rating - 1464.06)).toBeLessThan(1);
    expect(Math.abs(out.rd - 151.52)).toBeLessThan(1);
    expect(out.volatility).toBeCloseTo(0.05999, 4);
  });
  it("only grows RD (capped at 350) without games", () => {
    const out = glickoUpdate({ rating: 1600, rd: 100, volatility: 0.06 }, []);
    expect(out.rating).toBe(1600);
    expect(out.rd).toBeGreaterThan(100);
  });
  it("a win raises and a loss lowers the rating", () => {
    const p = { rating: 1500, rd: 350, volatility: 0.06 };
    const opp = { rating: 1500, rd: 350 };
    expect(glickoUpdate(p, [{ ...opp, score: 1 }]).rating).toBeGreaterThan(1500);
    expect(glickoUpdate(p, [{ ...opp, score: 0 }]).rating).toBeLessThan(1500);
  });
});

describe("replayMatches", () => {
  const single = (
    id: string,
    at: string,
    a: string,
    b: string,
    ga: number,
    gb: number,
  ): RatedMatch => ({
    id,
    confirmedAt: at,
    sideA: [a],
    sideB: [b],
    gamesA: ga,
    gamesB: gb,
  });
  const matches = [
    single("m2", "2026-01-02", "p1", "p3", 2, 1),
    single("m1", "2026-01-01", "p1", "p2", 2, 0),
    {
      id: "m3",
      confirmedAt: "2026-01-03",
      sideA: ["p1", "p2"],
      sideB: ["p3", "p4"],
      gamesA: 0,
      gamesB: 2,
    },
  ];
  it("is deterministic and order-independent for the input list", () => {
    const a = replayMatches(matches);
    const b = replayMatches([...matches].reverse());
    const byKey = (m: typeof a) => [...m.entries()].sort(([x], [y]) => x.localeCompare(y));
    expect(byKey(a)).toEqual(byKey(b));
    expect(a.get("singles:p1")!.matches).toBe(2);
    expect(a.get("singles:p1")!.wins).toBe(2);
    expect(a.get("singles:p1")!.rating).toBeGreaterThan(1500);
    expect(a.get("singles:p2")!.rating).toBeLessThan(1500);
  });
  it("rates doubles separately against the team average", () => {
    const s = replayMatches(matches);
    expect(s.get("doubles:p1")!.rating).toBeLessThan(1500);
    expect(s.get("doubles:p3")!.rating).toBeGreaterThan(1500);
    expect(s.get("doubles:p3")!.rating).toBeCloseTo(s.get("doubles:p4")!.rating, 6);
  });
  it("ignores undecided and incomplete results", () => {
    const s = replayMatches([
      single("x", "2026-01-01", "a", "b", 1, 1),
      { id: "y", confirmedAt: "2026-01-01", sideA: ["a"], sideB: ["b", "c"], gamesA: 2, gamesB: 0 },
    ]);
    expect(s.size).toBe(0);
  });
});
