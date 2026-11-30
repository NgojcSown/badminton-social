export type ListState = "loading" | "empty" | "list";

/**
 * Which body a list shows. `rows` is null until the first fetch resolves, so the empty state only
 * appears after a loaded result with 0 rows.
 */
export function listState(rows: readonly unknown[] | null): ListState {
  if (rows === null) return "loading";
  return rows.length > 0 ? "list" : "empty";
}
