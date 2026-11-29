import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./db/types";
import { avatarUrl } from "./player-profile";

// Platform-neutral notification inbox helpers, shared by web and mobile. No React, no i18n runtime:
// `describeNotification` returns i18n keys + params and a route; the UI translates and renders.

type Client = SupabaseClient<Database>;
type NotificationBase = Database["public"]["Tables"]["notifications"]["Row"];

export const NOTIFICATION_PAGE_SIZE = 30;
const TIME_ZONE = "Asia/Ho_Chi_Minh";

export interface NotificationActor {
  id: string;
  name: string | null;
  /** Public URL, or null when the actor has no avatar. */
  avatarUrl: string | null;
}

export interface NotificationItem extends NotificationBase {
  actor: NotificationActor | null;
}

export interface NotificationPage {
  items: NotificationItem[];
  hasMore: boolean;
}

/**
 * One page of notifications (newest first) with the actor's name and avatar joined in.
 * Pass the last item's `created_at` as `before` to load the next page.
 * The actor is read from `player_profiles` in a second query: `notifications.actor_id` has foreign keys
 * to both `profiles` and the `player_profiles` view, which makes a PostgREST embed ambiguous.
 */
export async function fetchNotificationPage(
  client: Client,
  opts: { before?: string | null; limit?: number } = {},
): Promise<NotificationPage> {
  const limit = opts.limit ?? NOTIFICATION_PAGE_SIZE;
  let query = client
    .from("notifications")
    .select("*")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(limit + 1);
  if (opts.before) query = query.lt("created_at", opts.before);
  const { data } = await query;
  const rows = data ?? [];
  const hasMore = rows.length > limit;
  const page = rows.slice(0, limit);

  const actorIds = [...new Set(page.map((n) => n.actor_id).filter((id): id is string => !!id))];
  const actors = new Map<string, NotificationActor>();
  if (actorIds.length > 0) {
    const { data: people } = await client
      .from("player_profiles")
      .select("id, display_name, avatar_path")
      .in("id", actorIds);
    for (const p of people ?? []) {
      if (!p.id) continue;
      actors.set(p.id, {
        id: p.id,
        name: p.display_name,
        avatarUrl: avatarUrl(client, p.avatar_path),
      });
    }
  }
  return {
    items: page.map((n) => ({ ...n, actor: n.actor_id ? (actors.get(n.actor_id) ?? null) : null })),
    hasMore,
  };
}

// ===== display parts =====

export interface NotificationDisplay {
  /** Fully qualified translation key (`ns:path`) for the sentence. */
  textKey: string;
  /** Translation key to use when `textKey` has no entry (i18next `defaultValue`). Always exists. */
  fallbackKey: string;
  params: { name?: string; count?: number; note?: string };
  /** Secondary text (club, session, tournament or venue name), if any. */
  title: string | null;
  /** In-app route the row leads to, or null when there is nowhere to go (e.g. a warning). */
  href: string | null;
}

interface NotificationData {
  event?: string;
  title?: string;
  note?: string;
  post_id?: string;
  conversation_id?: string;
  club_id?: string;
  session_id?: string;
  match_id?: string;
  tournament_id?: string;
  booking_id?: string;
  invite_id?: string;
}

const str = (v: unknown): string | null => (typeof v === "string" && v ? v : null);

function target(n: Pick<NotificationItem, "type" | "data" | "actor">): string | null {
  const d = n.data as NotificationData;
  switch (n.type) {
    case "like":
    case "comment":
      return d.post_id ? `/posts/${d.post_id}` : "/feed";
    case "message":
      return d.conversation_id ? `/messages/${d.conversation_id}` : "/messages";
    case "booking":
      return "/bookings";
    case "invite":
      if (d.club_id) return `/clubs/${d.club_id}`;
      // "X accepted / declined your invite" is about X: open their profile.
      if ((d.event === "accepted" || d.event === "declined") && n.actor)
        return `/players/${n.actor.id}`;
      return "/partners";
    case "session_reminder":
      if (d.tournament_id) return `/tournaments/${d.tournament_id}`;
      return d.session_id ? `/sessions/${d.session_id}` : null;
    default:
      return null;
  }
}

/** Turns one notification into i18n keys, params and a route. Pure. */
export function describeNotification(
  n: Pick<NotificationItem, "type" | "data" | "actor">,
  others = 0,
  unknownName = "",
): NotificationDisplay {
  const d = n.data as NotificationData;
  const event = str(d.event);
  const name = n.actor?.name || unknownName;
  // English needs "1 other" vs "2 others"; i18next plurals are not used by the shared keys.
  const shape = others === 0 ? "one" : others === 1 ? "oneOther" : "many";
  const base = {
    fallbackKey: `safety:type.${n.type}`,
    title: str(d.title),
    href: target(n),
  };
  const withName = { name, count: others };

  switch (n.type) {
    case "like":
    case "comment":
      return { ...base, textKey: `notifications:text.${n.type}.${shape}`, params: withName };
    case "message":
      return { ...base, textKey: "notifications:text.message", params: withName };
    case "invite":
      if (event && !event.startsWith("club_")) {
        return { ...base, textKey: `notifications:text.invite.${event}`, params: withName };
      }
      if (event) return { ...base, textKey: `clubs:notif.${event}`, params: withName };
      return { ...base, textKey: "notifications:text.invite.received", params: withName };
    case "warning":
      return {
        ...base,
        textKey: str(d.note) ? "notifications:text.warning" : "notifications:text.warningNoNote",
        params: { note: str(d.note) ?? undefined },
      };
    default:
      // session_reminder (clubs, sessions, tournaments) and booking events live in `clubs:notif.*`.
      return {
        ...base,
        textKey: event ? `clubs:notif.${event}` : base.fallbackKey,
        params: withName,
      };
  }
}

// ===== grouping =====

export type DayBucket = "today" | "yesterday" | "earlier";

export interface NotificationGroup {
  /** Stable key: the newest member's id. */
  key: string;
  /** Newest member, used for text, time and the actor shown first. */
  latest: NotificationItem;
  ids: string[];
  /** Distinct actors, newest first (max length = number of members). */
  actors: NotificationActor[];
  /** Actors beyond the first one: "Lan and `others` more". */
  others: number;
  unread: boolean;
  /** Ids still unread (to mark read on click). */
  unreadIds: string[];
  display: NotificationDisplay;
}

export interface NotificationDay {
  /** `YYYY-MM-DD` in Asia/Ho_Chi_Minh. */
  day: string;
  bucket: DayBucket;
  groups: NotificationGroup[];
}

const dayFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
export const dayKey = (d: Date | string | number): string => dayFmt.format(new Date(d));

export function dayBucket(day: string, now: Date | number = new Date()): DayBucket {
  const today = dayKey(now);
  if (day === today) return "today";
  const yesterday = dayKey(new Date(new Date(`${today}T12:00:00Z`).getTime() - 86_400_000));
  return day === yesterday ? "yesterday" : "earlier";
}

/** Likes and comments on the same post collapse into one row. */
function groupKey(n: NotificationItem): string | null {
  const d = n.data as NotificationData;
  if ((n.type === "like" || n.type === "comment") && d.post_id) return `${n.type}:${d.post_id}`;
  return null;
}

/**
 * Groups a newest-first list by day, then collapses same type + same target within a day.
 * Pure: `now` is injected for tests.
 */
export function groupNotifications(
  items: NotificationItem[],
  now: Date | number = new Date(),
  unknownName = "",
): NotificationDay[] {
  const days: NotificationDay[] = [];
  const open = new Map<string, NotificationGroup>();

  for (const n of items) {
    const day = dayKey(n.created_at);
    let bucket = days[days.length - 1];
    if (!bucket || bucket.day !== day) {
      bucket = { day, bucket: dayBucket(day, now), groups: [] };
      days.push(bucket);
    }
    const gk = groupKey(n);
    const mapKey = gk ? `${day}|${gk}` : null;
    const existing = mapKey ? open.get(mapKey) : undefined;
    if (existing) {
      existing.ids.push(n.id);
      if (!n.read_at) {
        existing.unread = true;
        existing.unreadIds.push(n.id);
      }
      if (n.actor && !existing.actors.some((a) => a.id === n.actor!.id))
        existing.actors.push(n.actor);
      continue;
    }
    const group: NotificationGroup = {
      key: n.id,
      latest: n,
      ids: [n.id],
      actors: n.actor ? [n.actor] : [],
      others: 0,
      unread: !n.read_at,
      unreadIds: n.read_at ? [] : [n.id],
      display: describeNotification(n, 0, unknownName),
    };
    if (mapKey) open.set(mapKey, group);
    bucket.groups.push(group);
  }

  for (const day of days) {
    for (const g of day.groups) {
      g.others = Math.max(0, g.actors.length - 1);
      if (g.ids.length > 1) {
        // Same person liking/commenting repeatedly: no "and N others", but still one row.
        g.display = describeNotification(g.latest, g.others, unknownName);
      }
    }
  }
  return days;
}

/** Merges a Realtime row into a list, newest first, replacing any row with the same id. */
export function upsertNotification(
  list: NotificationItem[],
  row: NotificationItem,
): NotificationItem[] {
  const next = [row, ...list.filter((n) => n.id !== row.id)];
  return next.sort((a, b) =>
    a.created_at === b.created_at ? (a.id < b.id ? 1 : -1) : a.created_at < b.created_at ? 1 : -1,
  );
}
