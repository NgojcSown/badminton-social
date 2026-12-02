import { render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ConversationRow, MessageRow } from "@bsn/core";
import { I18nextProvider, createI18n } from "@bsn/i18n";

// One stable client: ChatThread keys effects on the client identity.
const chain: Record<string, unknown> = {};
chain.select = () => chain;
chain.eq = () => chain;
chain.then = (cb: (r: { data: unknown[] }) => unknown) => Promise.resolve(cb({ data: [] }));
const client = { from: () => chain };
vi.mock("../lib/supabase/browser", () => ({ getBrowserClient: () => client }));
vi.mock("../lib/resize-image", () => ({ resizePostImage: async (f: File) => f }));
vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }),
}));

let messages: MessageRow[] = [];
const conv: ConversationRow = {
  id: "c1",
  user_a: "me",
  user_b: "other",
  a_read_seq: 10,
  b_read_seq: 10,
  created_at: "2026-11-01T00:00:00Z",
  last_message_at: null,
};

vi.mock("@bsn/core", async (orig) => ({
  ...(await orig<typeof import("@bsn/core")>()),
  fetchConversation: async () => conv,
  fetchConversations: async () => [{ id: "c1", other_name: "Lan", blocked: false }],
  fetchMessages: async () => messages,
  markConversationRead: async () => true,
  subscribeToConversation: () => () => {},
  chatImageUrl: async () => null,
  createOutbox: () => ({
    flush: async () => ({ sent: [], failed: [] }),
    pending: async () => [],
    enqueue: async () => {},
  }),
}));

import { ChatThread } from "../components/chat/ChatThread";

function msg(seq: number, sender: string, created_at: string, body: string): MessageRow {
  return {
    id: `m${seq}`,
    seq,
    sender_id: sender,
    conversation_id: "c1",
    client_id: `cl${seq}`,
    body,
    image_path: null,
    created_at,
  };
}

function renderThread(locale: "vi" | "en" = "vi") {
  render(
    <I18nextProvider i18n={createI18n(locale)}>
      <ChatThread conversationId="c1" userId="me" />
    </I18nextProvider>,
  );
}

const follows = (a: Node, b: Node) =>
  Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

describe("ChatThread timestamps and day separators (UX-023)", () => {
  beforeEach(() => {
    // 22:00 on 1 Dec 2026 in Viet Nam. Only Date is faked so promises still resolve.
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-01T15:00:00Z"));
    messages = [
      msg(1, "me", "2026-11-30T03:00:00Z", "Tối nay chơi không?"), // 10:00 30/11 VN
      msg(2, "other", "2026-11-30T03:05:00Z", "Có nhé"), // 10:05 30/11 VN
      msg(3, "me", "2026-12-01T13:05:00Z", "Mai gặp"), // 20:05 01/12 VN
    ];
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("UX-023: each message shows its Vietnam HH:mm time", async () => {
    renderThread();
    await waitFor(() => expect(screen.getAllByTestId("message")).toHaveLength(3));
    const times = screen
      .getAllByTestId("message")
      .map((m) => within(m).getByTestId("message-time").textContent?.trim());
    expect(times).toEqual(["10:00", "10:05", "20:05"]);
  });

  it("UX-023: a separator precedes the first message and each change of Vietnam day", async () => {
    renderThread();
    await waitFor(() => expect(screen.getAllByTestId("message")).toHaveLength(3));
    const seps = screen.getAllByTestId("day-separator");
    expect(seps).toHaveLength(2);
    for (const s of seps) expect(s).toHaveAttribute("role", "separator");
    expect(seps.map((s) => s.textContent?.trim())).toEqual(["Hôm qua", "Hôm nay"]);
    const msgs = screen.getAllByTestId("message");
    expect(follows(seps[0]!, msgs[0]!)).toBe(true);
    expect(follows(msgs[1]!, seps[1]!)).toBe(true);
    expect(follows(seps[1]!, msgs[2]!)).toBe(true);
  });

  it("UX-023: separators are exposed to assistive tech with role=separator", async () => {
    renderThread();
    await waitFor(() => expect(screen.getAllByTestId("message")).toHaveLength(3));
    expect(screen.getAllByRole("separator").length).toBeGreaterThanOrEqual(2);
  });

  it("UX-023: English labels are Yesterday / Today", async () => {
    renderThread("en");
    await waitFor(() => expect(screen.getAllByTestId("message")).toHaveLength(3));
    expect(screen.getAllByTestId("day-separator").map((s) => s.textContent?.trim())).toEqual([
      "Yesterday",
      "Today",
    ]);
  });

  it("UX-023: two messages on the same Vietnam day get exactly one separator", async () => {
    messages = [
      msg(1, "me", "2026-12-01T01:00:00Z", "a"),
      msg(2, "other", "2026-12-01T13:00:00Z", "b"),
    ];
    renderThread();
    await waitFor(() => expect(screen.getAllByTestId("message")).toHaveLength(2));
    expect(screen.getAllByTestId("day-separator")).toHaveLength(1);
    expect(screen.getByTestId("day-separator")).toHaveTextContent("Hôm nay");
  });

  it("UX-023: messages either side of Vietnam midnight on the same UTC date are split", async () => {
    messages = [
      msg(1, "me", "2026-11-30T16:30:00Z", "a"), // 23:30 30/11 VN
      msg(2, "other", "2026-11-30T17:30:00Z", "b"), // 00:30 01/12 VN
    ];
    renderThread();
    await waitFor(() => expect(screen.getAllByTestId("message")).toHaveLength(2));
    expect(screen.getAllByTestId("day-separator").map((s) => s.textContent?.trim())).toEqual([
      "Hôm qua",
      "Hôm nay",
    ]);
  });

  it("UX-023: an older day is labelled with its dd/mm date", async () => {
    messages = [msg(1, "me", "2026-11-28T05:00:00Z", "cũ")];
    renderThread();
    await waitFor(() => expect(screen.getAllByTestId("message")).toHaveLength(1));
    expect(screen.getByTestId("day-separator").textContent).toContain("28/11");
  });

  it("UX-023: the read receipt stays under the last own message", async () => {
    renderThread();
    await waitFor(() => expect(screen.getAllByTestId("message")).toHaveLength(3));
    const receipts = await screen.findAllByTestId("receipt");
    expect(receipts).toHaveLength(1);
    expect(receipts[0]).toHaveTextContent("Đã xem");
    expect(screen.getAllByTestId("message")[2]).toContainElement(receipts[0]!);
  });
});
