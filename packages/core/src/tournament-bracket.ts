/**
 * Pure bracket generation for tournaments (no I/O). The result is sent to the `generate_tournament_bracket` RPC,
 * which persists it and handles advancement. Seeds: 1 = strongest.
 */

export type BracketType = "groups_knockout" | "single_elimination";

export interface SeedEntry {
  id: string;
  /** Average skill level of the entry's players (1-7); null when unknown. */
  level: number | null;
  /** Registration order tie-break (ISO time or sortable string). */
  registeredAt: string;
  /** Rating (R2 rankings); wins over level when present. */
  rating?: number | null;
}

export type Slot = { entry: string } | { group: number; rank: number } | null;

export interface PlannedMatch {
  key: string;
  stage: "group" | "knockout";
  group_no: number | null;
  round: number;
  match_no: number;
  a: Slot;
  b: Slot;
  next: string | null;
  next_slot: "a" | "b" | null;
}

export interface BracketPlan {
  /** Entry ids by seed (index 0 = seed 1). */
  seeds: string[];
  groups: string[][] | null;
  matches: PlannedMatch[];
}

/** Strongest first: rating, then level, then earlier registration. */
export function seedEntries(entries: SeedEntry[]): string[] {
  return [...entries]
    .sort(
      (x, y) =>
        (y.rating ?? 0) - (x.rating ?? 0) ||
        (y.level ?? 0) - (x.level ?? 0) ||
        x.registeredAt.localeCompare(y.registeredAt) ||
        x.id.localeCompare(y.id),
    )
    .map((e) => e.id);
}

export function nextPowerOfTwo(n: number): number {
  let p = 1;
  while (p < n) p *= 2;
  return p;
}

/** Standard seeding order for a bracket of `size` (power of 2): [1, size, ...] so 1 and 2 meet only in the final. */
export function bracketOrder(size: number): number[] {
  let order = [1];
  while (order.length < size) {
    const total = order.length * 2;
    order = order.flatMap((s) => [s, total + 1 - s]);
  }
  return order;
}

/** A participant of a knockout: a known entry, or a group placement resolved later. */
type Ref = { slot: Exclude<Slot, null>; from?: undefined } | { from: string; slot?: undefined };

/**
 * Builds a single-elimination tree for participants ordered by seed. Seeds beyond the participant count are byes: the
 * opposing seed skips round 1 (it is placed directly in its round-2 slot). Total matches = participants - 1.
 */
export function buildKnockout(
  participants: Exclude<Slot, null>[],
  opts: { prefix?: string; firstRound?: number } = {},
): PlannedMatch[] {
  const prefix = opts.prefix ?? "K";
  const n = participants.length;
  if (n < 2) return [];
  const size = nextPowerOfTwo(n);
  let level: (Ref | null)[] = bracketOrder(size).map((seed) =>
    seed <= n ? { slot: participants[seed - 1]! } : null,
  );
  const matches: PlannedMatch[] = [];
  const byKey = new Map<string, PlannedMatch>();
  let round = opts.firstRound ?? 1;
  while (level.length > 1) {
    const nextLevel: (Ref | null)[] = [];
    let no = 0;
    for (let i = 0; i < level.length; i += 2) {
      const l = level[i] ?? null;
      const r = level[i + 1] ?? null;
      if (!l || !r) {
        nextLevel.push(l ?? r); // bye: the other side advances untouched
        continue;
      }
      no += 1;
      const key = `${prefix}${round}-${no}`;
      const m: PlannedMatch = {
        key,
        stage: "knockout",
        group_no: null,
        round,
        match_no: no,
        a: l.slot ?? null,
        b: r.slot ?? null,
        next: null,
        next_slot: null,
      };
      matches.push(m);
      byKey.set(key, m);
      for (const [ref, side] of [
        [l, "a"],
        [r, "b"],
      ] as const) {
        if (ref.from) {
          const child = byKey.get(ref.from)!;
          child.next = key;
          child.next_slot = side;
        }
      }
      nextLevel.push({ from: key });
    }
    level = nextLevel;
    round += 1;
  }
  return matches;
}

/** Splits seeded entries into `count` groups, snake order (1..g, g..1, ...) so groups are balanced. */
export function snakeGroups(seeds: string[], count: number): string[][] {
  const groups: string[][] = Array.from({ length: count }, () => []);
  seeds.forEach((id, i) => {
    const row = Math.floor(i / count);
    const col = i % count;
    groups[row % 2 === 0 ? col : count - 1 - col]!.push(id);
  });
  return groups;
}

/** Group count: groups of 3-4 (ceil(n / 4), at least 2). */
export function groupCountFor(n: number): number {
  return Math.max(2, Math.ceil(n / 4));
}

/** Round-robin pairings via the circle method; returns rounds of [a, b] pairs. */
export function roundRobin(ids: string[]): [string, string][][] {
  const list: (string | null)[] = [...ids];
  if (list.length % 2 === 1) list.push(null);
  const n = list.length;
  const rounds: [string, string][][] = [];
  for (let r = 0; r < n - 1; r++) {
    const pairs: [string, string][] = [];
    for (let i = 0; i < n / 2; i++) {
      const a = list[i]!;
      const b = list[n - 1 - i]!;
      if (a && b) pairs.push([a, b]);
    }
    rounds.push(pairs);
    list.splice(1, 0, list.pop()!); // rotate all but the first
  }
  return rounds;
}

function firstRoundGroupClashes(order: { group: number; rank: number }[]): number {
  const size = nextPowerOfTwo(order.length);
  const seedAt = bracketOrder(size);
  let clashes = 0;
  for (let i = 0; i < seedAt.length; i += 2) {
    const x = order[seedAt[i]! - 1];
    const y = order[seedAt[i + 1]! - 1];
    if (x && y && x.group === y.group) clashes += 1;
  }
  return clashes;
}

/**
 * Knockout seeding order for group qualifiers: all group winners first, then runners-up, ... Within a rank the
 * group order is tried ascending, reversed and rotated; the variant with the fewest same-group first-round clashes wins.
 */
export function qualifierOrder(
  groupSizes: number[],
  advance: number,
): { group: number; rank: number }[] {
  const ranks: number[][] = [];
  for (let r = 1; r <= advance; r++) {
    ranks.push(groupSizes.flatMap((size, i) => (size >= r ? [i + 1] : [])));
  }
  const variants = (groups: number[]): number[][] => {
    const out: number[][] = [groups, [...groups].reverse()];
    for (let k = 1; k < groups.length; k++) out.push([...groups.slice(k), ...groups.slice(0, k)]);
    return out;
  };
  let best: { group: number; rank: number }[] | null = null;
  let bestScore = Infinity;
  const search = (idx: number, acc: { group: number; rank: number }[]) => {
    if (idx === ranks.length) {
      const score = firstRoundGroupClashes(acc);
      if (score < bestScore) {
        bestScore = score;
        best = acc;
      }
      return;
    }
    for (const v of idx === 0 ? [ranks[0]!] : variants(ranks[idx]!)) {
      search(idx + 1, [...acc, ...v.map((group) => ({ group, rank: idx + 1 }))]);
    }
  };
  search(0, []);
  return best ?? [];
}

export const MIN_ENTRIES: Record<BracketType, number> = {
  groups_knockout: 4,
  single_elimination: 2,
};

/** Generates the full plan for the approved entries. Throws when there are too few entries. */
export function generateBracket(
  entries: SeedEntry[],
  type: BracketType,
  advancePerGroup = 2,
): BracketPlan {
  if (entries.length < MIN_ENTRIES[type]) throw new Error("not enough entries");
  const seeds = seedEntries(entries);
  if (type === "single_elimination") {
    return {
      seeds,
      groups: null,
      matches: buildKnockout(seeds.map((entry) => ({ entry }))),
    };
  }
  const groups = snakeGroups(seeds, groupCountFor(seeds.length));
  const matches: PlannedMatch[] = [];
  groups.forEach((ids, gi) => {
    let no = 0;
    roundRobin(ids).forEach((pairs, ri) => {
      for (const [a, b] of pairs) {
        no += 1;
        matches.push({
          key: `G${gi + 1}-${no}`,
          stage: "group",
          group_no: gi + 1,
          round: ri + 1,
          match_no: no,
          a: { entry: a },
          b: { entry: b },
          next: null,
          next_slot: null,
        });
      }
    });
  });
  const order = qualifierOrder(
    groups.map((g) => g.length),
    advancePerGroup,
  );
  matches.push(...buildKnockout(order.map((o) => ({ group: o.group, rank: o.rank }))));
  return { seeds, groups, matches };
}
