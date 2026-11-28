export type ReadableRow = { read_at: string | null };

/**
 * Runs the server-side "mark all unread as read" call and, only if it succeeded, returns the rows
 * with `read_at` filled in. Returns `null` when the call failed so the list stays as it was.
 */
export async function applyMarkAllRead<T extends ReadableRow>(
  rows: T[],
  markRead: () => Promise<boolean>,
  now: () => string = () => new Date().toISOString(),
): Promise<T[] | null> {
  if (!(await markRead())) return null;
  const stamp = now();
  return rows.map((r) => ({ ...r, read_at: r.read_at ?? stamp }));
}
