import { uniqueChannelName } from "./realtime";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./db/types";

type Client = SupabaseClient<Database>;

export type NotificationRow = Database["public"]["Tables"]["notifications"]["Row"];
export type ReportRow = Database["public"]["Tables"]["reports"]["Row"];
export type ReportReason = ReportRow["reason"];
export type ReportTargetType = ReportRow["target_type"];
export type ModerationAction =
  "dismiss" | "hide_content" | "remove_content" | "warn_user" | "ban_user" | "unban_user";

// ===== notifications (in-app inbox) =====

export async function fetchNotifications(client: Client, limit = 50): Promise<NotificationRow[]> {
  const { data } = await client
    .from("notifications")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  return data ?? [];
}

export async function fetchUnreadCount(client: Client): Promise<number> {
  const { count } = await client
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .is("read_at", null);
  return count ?? 0;
}

export async function markNotificationsRead(client: Client, ids?: string[]): Promise<boolean> {
  let query = client
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .is("read_at", null);
  if (ids) query = query.in("id", ids);
  const { error } = await query;
  return !error;
}

/** Subscribes to new/updated notifications of `userId` over Realtime. Returns an unsubscribe function. */
export function subscribeToNotifications(
  client: Client,
  userId: string,
  onChange: (row: NotificationRow, event: "INSERT" | "UPDATE") => void,
): () => void {
  const channel = client
    .channel(uniqueChannelName(`notifications:${userId}`))
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` },
      (payload) => {
        if (payload.eventType === "DELETE") return;
        onChange(payload.new as NotificationRow, payload.eventType);
      },
    )
    .subscribe();
  return () => {
    void client.removeChannel(channel);
  };
}

// ===== block / report =====

export async function blockUser(
  client: Client,
  blockerId: string,
  blockedId: string,
): Promise<boolean> {
  const { error } = await client
    .from("user_blocks")
    .insert({ blocker_id: blockerId, blocked_id: blockedId });
  return !error || error.code === "23505";
}

export async function unblockUser(
  client: Client,
  blockerId: string,
  blockedId: string,
): Promise<boolean> {
  const { error } = await client
    .from("user_blocks")
    .delete()
    .eq("blocker_id", blockerId)
    .eq("blocked_id", blockedId);
  return !error;
}

export async function reportContent(
  client: Client,
  report: {
    reporterId: string;
    targetType: ReportTargetType;
    targetId: string;
    targetUserId?: string;
    reason: ReportReason;
    details?: string;
  },
): Promise<boolean> {
  const { error } = await client.from("reports").insert({
    reporter_id: report.reporterId,
    target_type: report.targetType,
    target_id: report.targetId,
    target_user_id: report.targetUserId ?? (report.targetType === "user" ? report.targetId : null),
    reason: report.reason,
    details: report.details ?? null,
  });
  return !error;
}

// ===== moderation (moderator/admin only; enforced in the database) =====

export async function fetchOpenReports(client: Client): Promise<ReportRow[]> {
  const { data } = await client
    .from("reports")
    .select("*")
    .eq("status", "open")
    .order("created_at", { ascending: true });
  return data ?? [];
}

export async function countOpenReports(client: Client): Promise<number> {
  const { count } = await client
    .from("reports")
    .select("id", { count: "exact", head: true })
    .eq("status", "open");
  return count ?? 0;
}

export interface ReportPerson {
  id: string;
  name: string;
}

export interface ReportCard {
  report: ReportRow;
  /** Text of the reported post/comment; null for other targets or when it no longer exists. */
  excerpt: string | null;
  /** First image of a reported post, if any (storage path). */
  image: string | null;
  /** Author of the reported item (or the reported user). */
  author: ReportPerson | null;
  reporter: ReportPerson | null;
  /** Reports on the same item in this list, including this one. */
  sameItemCount: number;
  /** In-app link to the item, if it has a page. */
  href: string | null;
}

export const EXCERPT_LENGTH = 200;

export function excerptOf(text: string | null | undefined, max = EXCERPT_LENGTH): string | null {
  const t = (text ?? "").replace(/\s+/g, " ").trim();
  if (!t) return null;
  return t.length > max ? `${t.slice(0, max).trimEnd()}…` : t;
}

export function reportHref(r: Pick<ReportRow, "target_type" | "target_id">): string | null {
  switch (r.target_type) {
    case "user":
      return `/players/${r.target_id}`;
    case "post":
    case "comment":
      return "/feed";
    default:
      return null;
  }
}

/** Joins reports with their targets and people. Pure, so it is unit-tested without a database. */
export function buildReportCards(
  reports: ReportRow[],
  posts: { id: string; body: string; images: string[] }[],
  comments: { id: string; body: string }[],
  people: { id: string; display_name: string | null }[],
): ReportCard[] {
  const postById = new Map(posts.map((p) => [p.id, p]));
  const commentById = new Map(comments.map((c) => [c.id, c]));
  const nameById = new Map(people.map((p) => [p.id, p.display_name ?? ""]));
  const counts = new Map<string, number>();
  for (const r of reports) {
    const key = `${r.target_type}:${r.target_id}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const person = (id: string | null): ReportPerson | null =>
    id ? { id, name: nameById.get(id) || "" } : null;
  return reports.map((r) => {
    const post = r.target_type === "post" ? postById.get(r.target_id) : undefined;
    const comment = r.target_type === "comment" ? commentById.get(r.target_id) : undefined;
    return {
      report: r,
      excerpt: excerptOf(post?.body ?? comment?.body ?? null),
      image: post?.images[0] ?? null,
      author: person(r.target_user_id ?? (r.target_type === "user" ? r.target_id : null)),
      reporter: person(r.reporter_id),
      sameItemCount: counts.get(`${r.target_type}:${r.target_id}`) ?? 1,
      href: reportHref(r),
    };
  });
}

/** Reports for the moderation queue: "open" oldest first, "done" (actioned/dismissed) newest first. */
export async function fetchReportCards(
  client: Client,
  tab: "open" | "done",
): Promise<ReportCard[]> {
  const base = client.from("reports").select("*");
  const { data } =
    tab === "open"
      ? await base.eq("status", "open").order("created_at", { ascending: true })
      : await base
          .neq("status", "open")
          .order("handled_at", { ascending: false, nullsFirst: false })
          .limit(100);
  const reports = data ?? [];
  const ids = (type: ReportTargetType) =>
    reports.filter((r) => r.target_type === type).map((r) => r.target_id);
  const personIds = [
    ...new Set(
      reports.flatMap((r) => [r.reporter_id, r.target_user_id].filter((x): x is string => !!x)),
    ),
  ];
  const [posts, comments, people] = await Promise.all([
    ids("post").length
      ? client.from("posts").select("id, body, images").in("id", ids("post"))
      : { data: [] },
    ids("comment").length
      ? client.from("post_comments").select("id, body").in("id", ids("comment"))
      : { data: [] },
    personIds.length
      ? client.from("profiles").select("id, display_name").in("id", personIds)
      : { data: [] },
  ]);
  return buildReportCards(reports, posts.data ?? [], comments.data ?? [], people.data ?? []);
}

export async function moderate(
  client: Client,
  action: ModerationAction,
  reportId: string,
  note?: string,
): Promise<boolean> {
  const { error } = await client.rpc("moderate", {
    p_action: action,
    p_report_id: reportId,
    p_note: note,
  });
  return !error;
}

export async function fetchIsModerator(client: Client): Promise<boolean> {
  const { data: auth } = await client.auth.getUser();
  if (!auth.user) return false;
  const { data } = await client
    .from("profiles")
    .select("role")
    .eq("id", auth.user.id)
    .maybeSingle();
  return data?.role === "admin" || data?.role === "moderator";
}

// ===== account deletion =====

export const DELETE_ACCOUNT_CONFIRMATION = "DELETE";

/** Calls the delete-account Edge Function as the signed-in user, then clears the local session. */
export async function deleteAccount(client: Client, confirmation: string): Promise<boolean> {
  if (confirmation !== DELETE_ACCOUNT_CONFIRMATION) return false;
  const { error } = await client.functions.invoke("delete-account", {
    body: { confirm: DELETE_ACCOUNT_CONFIRMATION },
  });
  if (error) return false;
  await client.auth.signOut({ scope: "local" });
  return true;
}
