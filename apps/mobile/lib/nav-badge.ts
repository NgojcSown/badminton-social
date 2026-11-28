/** Badge text for tab/header counters: 1..9, then "9+". Empty for zero or less. */
export function badgeText(count: number, max = 9): string {
  return count <= 0 ? "" : count > max ? `${max}+` : String(count);
}

/** Accessibility label with the count, e.g. "Notifications, 3 unread". No count when zero. */
export function labelWithCount(label: string, count: number, unreadWord: string): string {
  return count > 0 ? `${label}, ${count} ${unreadWord}` : label;
}

/** Tiny pub/sub so a screen that changes the unread state can ask the header badges to refetch. */
type Listener = () => void;
const listeners = new Set<Listener>();

export function onUnreadChanged(fn: Listener): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function emitUnreadChanged(): void {
  listeners.forEach((fn) => fn());
}
