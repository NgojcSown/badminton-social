/** Case-insensitive, trimmed search over a conversation's name and last message. */
export function filterConversations<T extends { other_name?: string | null; last_body?: string | null }>(
  rows: readonly T[],
  query: string,
): T[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...rows];
  return rows.filter((c) => `${c.other_name ?? ""} ${c.last_body ?? ""}`.toLowerCase().includes(q));
}
