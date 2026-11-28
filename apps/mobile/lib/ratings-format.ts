/** "+12" / "-8" / "+0": explicit sign so a rating change reads at a glance. */
export function formatDelta(delta: number): string {
  return `${delta >= 0 ? "+" : ""}${delta}`;
}

/** Confirmed matches still needed (min = RATING_MIN_MATCHES) before a provisional player gets a rank (never negative). */
export function matchesLeft(matchesPlayed: number, min: number): number {
  return Math.max(min - matchesPlayed, 0);
}

/** Bar heights (0..1, min 0.1) for a mini rating chart; flat history gives equal mid bars. */
export function chartBars(ratings: number[]): number[] {
  if (ratings.length === 0) return [];
  const lo = Math.min(...ratings);
  const span = Math.max(Math.max(...ratings) - lo, 1);
  return ratings.map((r) => 0.1 + 0.9 * ((r - lo) / span));
}
