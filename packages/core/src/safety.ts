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
