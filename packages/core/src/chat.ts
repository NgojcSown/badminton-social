import { newId } from "./ids";
import { uniqueChannelName } from "./realtime";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./db/types";
import type { ReportReason } from "./safety";

type Client = SupabaseClient<Database>;

export const MAX_MESSAGE_BODY = 2000;
export const CHAT_RATE_LIMIT_PER_MINUTE = 30;
export const CHAT_PAGE_SIZE = 30;
export const CHAT_IMAGE_MAX_PX = 1600;
export const CHAT_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const CHAT_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const CHAT_SIGNED_URL_SECONDS = 3600;

export type MessageRow = Database["public"]["Tables"]["messages"]["Row"];
export type ConversationRow = Database["public"]["Tables"]["conversations"]["Row"];
export type ConversationSummary =
  Database["public"]["Functions"]["list_conversations"]["Returns"][number];

/** Why a send/start failed; the UI maps each to a translated message (`chat:error.<kind>`). */
export type ChatErrorKind = "blocked" | "rateLimit" | "validation" | "forbidden" | "network";

export function classifyChatError(
  error: { code?: string; message?: string } | null,
): ChatErrorKind {
  const code = error?.code;
  if (code === "P0403") return "blocked";
  if (code === "P0429") return "rateLimit";
  if (code === "22023") return "validation";
  if (code === "42501" || code === "P0002") return "forbidden";
  return "network";
}

export type MessageProblem = "empty" | "body";

export function validateMessage(body: string, hasImage: boolean): MessageProblem | null {
  if (body.length > MAX_MESSAGE_BODY) return "body";
  return !body.trim() && !hasImage ? "empty" : null;
}

export function validateChatImageFile(file: {
  size: number;
  type: string;
}): "type" | "size" | null {
  if (!(CHAT_IMAGE_TYPES as readonly string[]).includes(file.type)) return "type";
  return file.size > CHAT_IMAGE_MAX_BYTES ? "size" : null;
}

/** Merges message lists by id (later copies win) and sorts by `seq`, the server's per-conversation order. */
export function mergeMessages(...lists: readonly (readonly MessageRow[])[]): MessageRow[] {
  const byId = new Map<string, MessageRow>();
  for (const list of lists) for (const m of list) byId.set(m.id, m);
  return [...byId.values()].sort((a, b) => a.seq - b.seq);
}

/** Read receipt: is my message at `seq` already read by the other side? */
export function isReadByOther(seq: number, otherReadSeq: number): boolean {
  return seq <= otherReadSeq;
}

/** Badge text: 1..99, then "99+". Empty for zero. */
export function unreadLabel(count: number): string {
  return count <= 0 ? "" : count > 99 ? "99+" : String(count);
}

export type StartResult = { ok: true; id: string } | { ok: false; error: ChatErrorKind };

export async function startConversation(client: Client, otherId: string): Promise<StartResult> {
  const { data, error } = await client.rpc("start_conversation", { p_other: otherId });
  return error || !data ? { ok: false, error: classifyChatError(error) } : { ok: true, id: data };
}

export async function fetchConversations(client: Client): Promise<ConversationSummary[]> {
  const { data, error } = await client.rpc("list_conversations");
  return error || !data ? [] : data;
}

export async function fetchConversation(
  client: Client,
  id: string,
): Promise<ConversationRow | null> {
  const { data } = await client.from("conversations").select("*").eq("id", id).maybeSingle();
  return data;
}

/**
 * Only the two participants may use the chat screen. RLS also lets a moderator read a reported
 * conversation, but the chat RPCs (mark read, send, report) reject non-members with 403.
 */
export function isConversationMember(
  conv: Pick<ConversationRow, "user_a" | "user_b"> | null,
  userId: string | null,
): boolean {
  return !!conv && !!userId && (conv.user_a === userId || conv.user_b === userId);
}

/** Newest-first page before `beforeSeq`, or everything after `afterSeq` (used to catch up after a reconnect). */
export async function fetchMessages(
  client: Client,
  conversationId: string,
  opts: { beforeSeq?: number; afterSeq?: number; limit?: number } = {},
): Promise<MessageRow[]> {
  let q = client.from("messages").select("*").eq("conversation_id", conversationId);
  if (opts.beforeSeq !== undefined) q = q.lt("seq", opts.beforeSeq);
  if (opts.afterSeq !== undefined) q = q.gt("seq", opts.afterSeq);
  const { data, error } = await q
    .order("seq", { ascending: opts.afterSeq === undefined ? false : true })
    .limit(opts.limit ?? (opts.afterSeq === undefined ? CHAT_PAGE_SIZE : 500));
  if (error || !data) return [];
  return mergeMessages(data);
}

export interface OutgoingMessage {
  clientId: string;
  conversationId: string;
  body: string;
  imagePath?: string | null;
}

export type SendResult = { ok: true; message: MessageRow } | { ok: false; error: ChatErrorKind };

/** Idempotent on `clientId`: retrying the same outgoing message never duplicates it. */
export async function sendMessage(client: Client, msg: OutgoingMessage): Promise<SendResult> {
  const { data, error } = await client.rpc("send_message", {
    p_conversation: msg.conversationId,
    p_body: msg.body,
    // The RPC accepts null (text-only message); the generated type does not model nullable args.
    p_image_path: (msg.imagePath ?? null) as string,
    p_client_id: msg.clientId,
  });
  return error || !data
    ? { ok: false, error: classifyChatError(error) }
    : { ok: true, message: data };
}

export async function markConversationRead(
  client: Client,
  conversationId: string,
): Promise<boolean> {
  const { error } = await client.rpc("mark_conversation_read", { p_conversation: conversationId });
  return !error;
}

export async function fetchUnreadMessageTotal(client: Client): Promise<number> {
  const { data, error } = await client.rpc("unread_message_total");
  return error || data == null ? 0 : data;
}

export async function reportConversation(
  client: Client,
  conversationId: string,
  reason: ReportReason,
  details?: string,
): Promise<boolean> {
  const { error } = await client.rpc("report_conversation", {
    p_conversation: conversationId,
    p_reason: reason,
    p_details: details,
  });
  return !error;
}

// ===== images (private bucket; reads go through short-lived signed URLs) =====

/** Uploads one (already resized) image into the conversation's folder; resolves to its storage path. */
export async function uploadChatImage(
  client: Client,
  conversationId: string,
  file: Blob | ArrayBuffer,
  contentType = "image/jpeg",
): Promise<string | null> {
  const ext = contentType === "image/png" ? "png" : contentType === "image/webp" ? "webp" : "jpg";
  const path = `${conversationId}/${newId()}.${ext}`;
  const { error } = await client.storage.from("chat-media").upload(path, file, { contentType });
  return error ? null : path;
}

export async function chatImageUrl(client: Client, path: string): Promise<string | null> {
  const { data, error } = await client.storage
    .from("chat-media")
    .createSignedUrl(path, CHAT_SIGNED_URL_SECONDS);
  return error ? null : data.signedUrl;
}

// ===== realtime =====

export interface ConversationHandlers {
  onMessage: (row: MessageRow) => void;
  /** Fired when either side's read position moves (read receipts). */
  onConversation: (row: ConversationRow) => void;
  /** `true` each time the channel (re)connects: the caller should fetch what it missed (`afterSeq`). */
  onConnected: (isReconnect: boolean) => void;
}

/** Subscribes to new messages and read-state changes of one conversation. Returns an unsubscribe function. */
export function subscribeToConversation(
  client: Client,
  conversationId: string,
  h: ConversationHandlers,
): () => void {
  let connectedBefore = false;
  const channel = client
    .channel(uniqueChannelName(`chat:${conversationId}`))
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "messages",
        filter: `conversation_id=eq.${conversationId}`,
      },
      (p) => h.onMessage(p.new as MessageRow),
    )
    .on(
      "postgres_changes",
      {
        event: "UPDATE",
        schema: "public",
        table: "conversations",
        filter: `id=eq.${conversationId}`,
      },
      (p) => h.onConversation(p.new as ConversationRow),
    )
    .subscribe((status) => {
      if (status === "SUBSCRIBED") {
        h.onConnected(connectedBefore);
        connectedBefore = true;
      }
    });
  return () => {
    void client.removeChannel(channel);
  };
}

/** Fires `onChange` on any message insert visible to the user (inbox list + unread badge refresh). */
export function subscribeToInbox(client: Client, userId: string, onChange: () => void): () => void {
  const channel = client
    .channel(uniqueChannelName(`inbox:${userId}`))
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, onChange)
    .on("postgres_changes", { event: "UPDATE", schema: "public", table: "conversations" }, onChange)
    .subscribe();
  return () => {
    void client.removeChannel(channel);
  };
}

// ===== offline outbox =====

export interface OutboxStorage {
  getItem(key: string): string | null | Promise<string | null>;
  setItem(key: string, value: string): void | Promise<void>;
}

export interface FlushResult {
  sent: MessageRow[];
  /** Dropped because the server refused them for good (blocked, invalid, forbidden). */
  failed: { msg: OutgoingMessage; error: ChatErrorKind }[];
  /** Still queued (network down or rate-limited): retry on the next reconnect. */
  pending: OutgoingMessage[];
}

/**
 * Persistent queue of unsent messages. `send` is idempotent on clientId, so a flush that dies midway
 * (response lost after the server stored the row) is safe to repeat. Order within the queue is preserved:
 * a transient failure stops the flush so later messages never overtake earlier ones.
 */
export function createOutbox(
  storage: OutboxStorage,
  send: (msg: OutgoingMessage) => Promise<SendResult>,
  key = "bsn_chat_outbox",
) {
  async function load(): Promise<OutgoingMessage[]> {
    try {
      const raw = await storage.getItem(key);
      return raw ? (JSON.parse(raw) as OutgoingMessage[]) : [];
    } catch {
      return [];
    }
  }
  const save = async (q: OutgoingMessage[]) => storage.setItem(key, JSON.stringify(q));
  // Serialise flushes so a reconnect + manual retry cannot interleave.
  let chain: Promise<unknown> = Promise.resolve();
  const serial = <T>(fn: () => Promise<T>): Promise<T> => {
    const next = chain.then(fn, fn);
    chain = next.catch(() => undefined);
    return next;
  };

  return {
    pending: load,
    enqueue: (msg: OutgoingMessage) =>
      serial(async () => {
        await save([...(await load()), msg]);
      }),
    flush: () =>
      serial(async (): Promise<FlushResult> => {
        const queue = await load();
        const result: FlushResult = { sent: [], failed: [], pending: [] };
        for (let i = 0; i < queue.length; i += 1) {
          const msg = queue[i]!;
          const r = await send(msg);
          if (r.ok) result.sent.push(r.message);
          else if (r.error === "network" || r.error === "rateLimit") {
            result.pending = queue.slice(i);
            break;
          } else result.failed.push({ msg, error: r.error });
        }
        await save(result.pending);
        return result;
      }),
  };
}
