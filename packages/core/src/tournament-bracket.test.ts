import { describe, expect, it } from "vitest";
import {
  bracketOrder,
  buildKnockout,
  generateBracket,
  qualifierOrder,
  roundRobin,
  seedEntries,
  snakeGroups,
  type PlannedMatch,
  type SeedEntry,
} from "./tournament-bracket";

const entries = (n: number): SeedEntry[] =>
  Array.from({ length: n }, (_, i) => ({
    id: `e${i + 1}`,
    level: 7 - (i % 7),
    registeredAt: `2026-11-28T10:${String(i).padStart(2, "0")}:00Z`,
  }));

const ko = (m: PlannedMatch[]) => m.filter((x) => x.stage === "knockout");
const entryOf = (s: PlannedMatch["a"]) => (s && "entry" in s ? s.entry : null);

describe("seeding", () => {
  it("orders by rating, then level, then registration time", () => {
    const list: SeedEntry[] = [
      { id: "late", level: 5, registeredAt: "2026-11-28T11:00:00Z" },
      { id: "early", level: 5, registeredAt: "2026-11-28T09:00:00Z" },
      { id: "top", level: 7, registeredAt: "2026-11-28T12:00:00Z" },
      { id: "rated", level: 1, rating: 1500, registeredAt: "2026-11-28T12:00:00Z" },
      { id: "none", level: null, registeredAt: "2026-11-28T08:00:00Z" },
    ];
    expect(seedEntries(list)).toEqual(["rated", "top", "early", "late", "none"]);
  });
  it("standard bracket order keeps 1 and 2 apart", () => {
    expect(bracketOrder(8)).toEqual([1, 8, 4, 5, 2, 7, 3, 6]);
    expect(bracketOrder(4)).toEqual([1, 4, 2, 3]);
  });
});

describe("single elimination", () => {
  it.each([5, 8, 12, 16])("builds n-1 matches for %i entries", (n) => {
    const plan = generateBracket(entries(n), "single_elimination");
    expect(plan.groups).toBeNull();
    expect(plan.matches).toHaveLength(n - 1);
    // every entry appears exactly once as a direct slot, and exactly one match has no successor (the final)
    const direct = plan.matches.flatMap((m) => [entryOf(m.a), entryOf(m.b)]).filter(Boolean);
    expect([...direct].sort()).toEqual(plan.seeds.slice().sort());
    expect(plan.matches.filter((m) => m.next === null)).toHaveLength(1);
  });

  it("5 entries: seeds 1-3 get byes, only 4 v 5 plays round 1", () => {
    const plan = generateBracket(entries(5), "single_elimination");
    const [s1, s2, s3, s4, s5] = plan.seeds;
    const r1 = plan.matches.filter((m) => m.round === 1);
    expect(r1).toHaveLength(1);
    expect([entryOf(r1[0]!.a), entryOf(r1[0]!.b)].sort()).toEqual([s4, s5].sort());
    const r2 = plan.matches.filter((m) => m.round === 2);
    expect(r2).toHaveLength(2);
    const slotsR2 = r2.flatMap((m) => [entryOf(m.a), entryOf(m.b)]);
    expect(slotsR2).toEqual(expect.arrayContaining([s1, s2, s3]));
    expect(r1[0]!.next).toBe(r2.find((m) => entryOf(m.a) === s1 || entryOf(m.b) === s1)!.key);
  });

  it("8 entries: no byes, 4+2+1 matches, 1 v 8 first", () => {
    const plan = generateBracket(entries(8), "single_elimination");
    expect(plan.matches.filter((m) => m.round === 1)).toHaveLength(4);
    expect(plan.matches.filter((m) => m.round === 2)).toHaveLength(2);
    expect(plan.matches.filter((m) => m.round === 3)).toHaveLength(1);
    const first = plan.matches[0]!;
    expect([entryOf(first.a), entryOf(first.b)]).toEqual([plan.seeds[0], plan.seeds[7]]);
  });

  it("12 entries: 4 byes, 4 first-round matches", () => {
    const plan = generateBracket(entries(12), "single_elimination");
    expect(plan.matches.filter((m) => m.round === 1)).toHaveLength(4);
    expect(plan.matches.filter((m) => m.round === 2)).toHaveLength(4);
    // top 4 seeds skip round 1
    const r1 = new Set(
      plan.matches.filter((m) => m.round === 1).flatMap((m) => [entryOf(m.a), entryOf(m.b)]),
    );
    for (const top of plan.seeds.slice(0, 4)) expect(r1.has(top)).toBe(false);
  });

  it("links winners into the right slots", () => {
    const m = buildKnockout([{ entry: "a" }, { entry: "b" }, { entry: "c" }, { entry: "d" }]);
    const semis = m.filter((x) => x.round === 1);
    expect(semis.map((s) => [s.next, s.next_slot])).toEqual([
      ["K2-1", "a"],
      ["K2-1", "b"],
    ]);
  });
});

describe("groups + knockout", () => {
  it("round robin plays every pair once", () => {
    for (const size of [2, 3, 4, 5]) {
      const ids = Array.from({ length: size }, (_, i) => `p${i}`);
      const pairs = roundRobin(ids).flat();
      expect(pairs).toHaveLength((size * (size - 1)) / 2);
      expect(new Set(pairs.map((p) => [...p].sort().join("|"))).size).toBe(pairs.length);
    }
  });

  it("snake seeding balances groups", () => {
    expect(snakeGroups(["1", "2", "3", "4", "5", "6", "7", "8"], 2)).toEqual([
      ["1", "4", "5", "8"],
      ["2", "3", "6", "7"],
    ]);
  });

  it.each([
    [5, [3, 2], 4, 3],
    [8, [4, 4], 4, 3],
    [12, [4, 4, 4], 6, 5],
    [16, [4, 4, 4, 4], 8, 7],
  ])("%i entries: groups %j, %i qualifiers, %i knockout matches", (n, sizes, quals, koMatches) => {
    const plan = generateBracket(entries(n), "groups_knockout");
    expect(plan.groups!.map((g) => g.length)).toEqual(sizes);
    const groupMatches = plan.matches.filter((m) => m.stage === "group");
    expect(groupMatches).toHaveLength(sizes.reduce((s, g) => s + (g * (g - 1)) / 2, 0));
    // every entry in exactly one group, and plays only within it
    expect(plan.groups!.flat().sort()).toEqual(plan.seeds.slice().sort());
    const k = ko(plan.matches);
    expect(k).toHaveLength(koMatches);
    const placements = k.flatMap((m) => [m.a, m.b]).filter((s) => s && "group" in s);
    expect(placements).toHaveLength(quals);
    expect(k.filter((m) => m.next === null)).toHaveLength(1);
  });

  it("12 entries: 6 qualifiers give 2 byes (group winners) and no same-group first round", () => {
    const plan = generateBracket(entries(12), "groups_knockout");
    const k = ko(plan.matches);
    const r1 = k.filter((m) => m.round === 1);
    expect(r1).toHaveLength(2);
    for (const m of r1) {
      const a = m.a as { group: number };
      const b = m.b as { group: number };
      expect(a.group).not.toBe(b.group);
    }
    // two group winners go straight to round 2
    const r2 = k.filter((m) => m.round === 2);
    const direct = r2.flatMap((m) => [m.a, m.b]).filter((s) => s && "group" in s);
    expect(direct).toHaveLength(2);
    expect(direct.every((s) => (s as { rank: number }).rank === 1)).toBe(true);
  });

  it("avoids same-group clashes in the first knockout round", () => {
    for (const sizes of [
      [3, 2],
      [4, 4],
      [4, 4, 4],
      [4, 4, 4, 4],
      [3, 3, 3],
      [4, 4, 4, 4, 4],
    ]) {
      const order = qualifierOrder(sizes, 2);
      const plan = buildKnockout(order);
      for (const m of plan.filter((x) => x.round === 1)) {
        expect((m.a as { group: number }).group).not.toBe((m.b as { group: number }).group);
      }
    }
  });

  it("rejects too few entries", () => {
    expect(() => generateBracket(entries(3), "groups_knockout")).toThrow();
    expect(() => generateBracket(entries(1), "single_elimination")).toThrow();
  });
});
