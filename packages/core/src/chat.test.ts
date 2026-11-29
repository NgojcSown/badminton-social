import { describe, expect, it } from "vitest";
import {
  classifyChatError,
  createOutbox,
  isConversationMember,
  isReadByOther,
  mergeMessages,
  unreadLabel,
  validateChatImageFile,
  validateMessage,
  type MessageRow,
  type OutgoingMessage,
  type OutboxStorage,
  type SendResult,
} from "./chat";

const row = (seq: number, id = `m${seq}`): MessageRow => ({
  id,
  seq,
  conversation_id: "c",
  sender_id: "u",
  body: `b${seq}`,
  image_path: null,
  client_id: `cl${seq}`,
  created_at: "2026-11-28T00:00:00Z",
});

describe("classifyChatError", () => {
  it("maps SQLSTATEs to UI kinds", () => {
    expect(classifyChatError({ code: "P0403" })).toBe("blocked");
    expect(classifyChatError({ code: "P0429" })).toBe("rateLimit");
    expect(classifyChatError({ code: "22023" })).toBe("validation");
    expect(classifyChatError({ code: "42501" })).toBe("forbidden");
    expect(classifyChatError({ message: "Failed to fetch" })).toBe("network");
    expect(classifyChatError(null)).toBe("network");
  });
});

describe("isConversationMember", () => {
  const conv = { user_a: "a", user_b: "b" };
  it("is true only for one of the two participants", () => {
    expect(isConversationMember(conv, "a")).toBe(true);
    expect(isConversationMember(conv, "b")).toBe(true);
    // A moderator can read a reported conversation (RLS) but is not a member: the chat UI's
    // RPCs (mark read, report, send) would answer 403 "not a member" (ITA-151).
    expect(isConversationMember(conv, "admin")).toBe(false);
  });
  it("is false for an unknown conversation or a signed-out user", () => {
    expect(isConversationMember(null, "a")).toBe(false);
    expect(isConversationMember(conv, null)).toBe(false);
  });
});

describe("validation helpers", () => {
  it("validates message bodies", () => {
    expect(validateMessage("hi", false)).toBeNull();
    expect(validateMessage("  ", false)).toBe("empty");
    expect(validateMessage("  ", true)).toBeNull();
    expect(validateMessage("x".repeat(2001), false)).toBe("body");
  });
  it("validates image files", () => {
    expect(validateChatImageFile({ size: 100, type: "image/png" })).toBeNull();
    expect(validateChatImageFile({ size: 100, type: "image/gif" })).toBe("type");
    expect(validateChatImageFile({ size: 6 * 1024 * 1024, type: "image/jpeg" })).toBe("size");
  });
  it("formats the unread badge and read receipts", () => {
    expect(unreadLabel(0)).toBe("");
    expect(unreadLabel(7)).toBe("7");
    expect(unreadLabel(120)).toBe("99+");
    expect(isReadByOther(5, 5)).toBe(true);
    expect(isReadByOther(6, 5)).toBe(false);
  });
});

describe("mergeMessages", () => {
  it("dedupes realtime + fetched copies and keeps server order", () => {
    const merged = mergeMessages([row(3), row(1)], [row(2), row(3)]);
    expect(merged.map((m) => m.seq)).toEqual([1, 2, 3]);
  });
});

function memory(): OutboxStorage & { data: Record<string, string> } {
  const data: Record<string, string> = {};
  return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => void (data[k] = v) };
}
const out = (n: number): OutgoingMessage => ({
  clientId: `c${n}`,
  conversationId: "conv",
  body: `m${n}`,
});

describe("outbox", () => {
  it("keeps messages while offline and delivers them in order on reconnect", async () => {
    let online = false;
    const delivered: string[] = [];
    const send = async (m: OutgoingMessage): Promise<SendResult> => {
      if (!online) return { ok: false, error: "network" };
      delivered.push(m.clientId);
      return { ok: true, message: row(delivered.length, m.clientId) };
    };
    const outbox = createOutbox(memory(), send);
    await outbox.enqueue(out(1));
    await outbox.enqueue(out(2));
    const offline = await outbox.flush();
    expect(offline.sent).toHaveLength(0);
    expect(offline.pending.map((m) => m.clientId)).toEqual(["c1", "c2"]);
    online = true;
    const back = await outbox.flush();
    expect(delivered).toEqual(["c1", "c2"]);
    expect(back.sent).toHaveLength(2);
    expect(await outbox.pending()).toEqual([]);
  });

  it("stops at the first transient failure so later messages cannot overtake", async () => {
    const seen: string[] = [];
    const send = async (m: OutgoingMessage): Promise<SendResult> => {
      seen.push(m.clientId);
      return m.clientId === "c1" ? { ok: false, error: "network" } : { ok: true, message: row(2) };
    };
    const outbox = createOutbox(memory(), send);
    await outbox.enqueue(out(1));
    await outbox.enqueue(out(2));
    await outbox.flush();
    expect(seen).toEqual(["c1"]);
    expect(await outbox.pending()).toHaveLength(2);
  });

  it("drops messages the server refuses for good (e.g. blocked)", async () => {
    const send = async (): Promise<SendResult> => ({ ok: false, error: "blocked" });
    const outbox = createOutbox(memory(), send);
    await outbox.enqueue(out(1));
    const r = await outbox.flush();
    expect(r.failed).toEqual([{ msg: out(1), error: "blocked" }]);
    expect(await outbox.pending()).toEqual([]);
  });
});
