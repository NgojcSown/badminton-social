"use client";

import Link from "next/link";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CHAT_PAGE_SIZE,
  MAX_MESSAGE_BODY,
  blockUser,
  chatImageUrl,
  createOutbox,
  fetchConversation,
  fetchConversations,
  fetchMessages,
  isReadByOther,
  markConversationRead,
  mergeMessages,
  reportConversation,
  sendMessage,
  subscribeToConversation,
  unblockUser,
  uploadChatImage,
  validateChatImageFile,
  validateMessage,
  type ChatErrorKind,
  type ConversationRow,
  type MessageRow,
  type OutgoingMessage,
} from "@bsn/core";
import { newId } from "@bsn/core";
import { Button, Heading } from "@bsn/ui/web";
import { useTranslation } from "@bsn/i18n";
import { ConfirmDialog } from "../ui/ConfirmDialog";
import { GlassSurface } from "../ui/GlassSurface";
import { getBrowserClient } from "../../lib/supabase/browser";
import { resizePostImage } from "../../lib/resize-image";
import { dayKey, dayLabel, messageTime, messageTitle } from "../../lib/chat-time";

const localStorageAdapter = {
  getItem: (k: string) => window.localStorage.getItem(k),
  setItem: (k: string, v: string) => window.localStorage.setItem(k, v),
};

function ChatImage({ path }: { path: string }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    void chatImageUrl(getBrowserClient(), path).then((u) => live && setSrc(u));
    return () => {
      live = false;
    };
  }, [path]);
  return src ? <img src={src} alt="" className="max-h-64 rounded-md" /> : null;
}

export function ChatThread({ conversationId, userId }: { conversationId: string; userId: string }) {
  const { t, i18n } = useTranslation("chat");
  const { t: tm } = useTranslation("manage");
  const [confirmBlock, setConfirmBlock] = useState(false);
  const client = getBrowserClient();
  const [conv, setConv] = useState<ConversationRow | null>(null);
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [queued, setQueued] = useState<OutgoingMessage[]>([]);
  const [otherName, setOtherName] = useState("");
  const [blocked, setBlocked] = useState(false);
  const [iBlocked, setIBlocked] = useState(false);
  const [more, setMore] = useState(false);
  const [text, setText] = useState("");
  const [error, setError] = useState<
    ChatErrorKind | "imageType" | "imageSize" | "imageUpload" | null
  >(null);
  const [info, setInfo] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [online, setOnline] = useState(true);
  const fileInput = useRef<HTMLInputElement>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const lastSeq = useRef(0);
  const pane = useRef<HTMLDivElement>(null);

  // Two-pane layout (lg+): opening a conversation moves keyboard focus into the thread.
  useEffect(() => {
    if (window.matchMedia?.("(min-width: 1024px)").matches)
      pane.current?.focus({ preventScroll: true });
  }, [conversationId]);

  const outbox = useMemo(
    () => createOutbox(localStorageAdapter, (m) => sendMessage(client, m)),
    [client],
  );

  const otherId = conv ? (conv.user_a === userId ? conv.user_b : conv.user_a) : null;
  const otherRead = conv ? (conv.user_a === userId ? conv.b_read_seq : conv.a_read_seq) : 0;

  const addMessages = useCallback((rows: MessageRow[]) => {
    setMessages((prev) => mergeMessages(prev, rows));
    for (const r of rows) lastSeq.current = Math.max(lastSeq.current, r.seq);
  }, []);

  const refreshMeta = useCallback(async () => {
    const list = await fetchConversations(client);
    const me = list.find((c) => c.id === conversationId);
    if (me) {
      setOtherName(me.other_name ?? "");
      setBlocked(me.blocked);
    }
  }, [client, conversationId]);

  const flush = useCallback(async () => {
    const r = await outbox.flush();
    if (r.sent.length) addMessages(r.sent);
    const first = r.failed[0];
    if (first) setError(first.error);
    setQueued(await outbox.pending());
  }, [outbox, addMessages]);

  // Initial load + realtime. On every (re)connect, fetch what was missed and resend the outbox.
  useEffect(() => {
    let live = true;
    void fetchConversation(client, conversationId).then((c) => live && setConv(c));
    void refreshMeta();
    void (async () => {
      const page = await fetchMessages(client, conversationId);
      if (!live) return;
      addMessages(page);
      setMore(page.length >= CHAT_PAGE_SIZE);
      void markConversationRead(client, conversationId);
    })();
    const unsub = subscribeToConversation(client, conversationId, {
      onMessage: (row) => {
        addMessages([row]);
        if (row.sender_id !== userId) void markConversationRead(client, conversationId);
      },
      onConversation: setConv,
      onConnected: (isReconnect) => {
        setOnline(true);
        if (isReconnect && lastSeq.current > 0) {
          void fetchMessages(client, conversationId, { afterSeq: lastSeq.current }).then((rows) => {
            addMessages(rows);
            if (rows.length) void markConversationRead(client, conversationId);
          });
        }
        void flush();
      },
    });
    const goOffline = () => setOnline(false);
    const goOnline = () => {
      setOnline(true);
      void flush();
    };
    window.addEventListener("offline", goOffline);
    window.addEventListener("online", goOnline);
    void outbox.pending().then((q) => live && setQueued(q));
    return () => {
      live = false;
      unsub();
      window.removeEventListener("offline", goOffline);
      window.removeEventListener("online", goOnline);
    };
  }, [client, conversationId, userId, addMessages, refreshMeta, flush, outbox]);

  useEffect(() => {
    if (!otherId) return;
    void client
      .from("user_blocks")
      .select("blocked_id")
      .eq("blocker_id", userId)
      .eq("blocked_id", otherId)
      .then(({ data }) => setIBlocked((data?.length ?? 0) > 0));
  }, [client, userId, otherId]);

  useEffect(() => {
    bottom.current?.scrollIntoView?.({ block: "end" });
  }, [messages.length, queued.length]);

  async function submit(body: string, imagePath: string | null) {
    setError(null);
    const msg: OutgoingMessage = {
      clientId: newId(),
      conversationId,
      body: body.trim(),
      imagePath,
    };
    // Always go through the outbox: if the network drops mid-send the message survives a reload.
    await outbox.enqueue(msg);
    setQueued(await outbox.pending());
    await flush();
  }

  async function onSend(e: React.FormEvent) {
    e.preventDefault();
    if (validateMessage(text, false)) return;
    const body = text;
    setText("");
    await submit(body, null);
  }

  async function onPickImage(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    setError(null);
    const problem = validateChatImageFile(file);
    if (problem) return setError(problem === "size" ? "imageSize" : "imageType");
    setUploading(true);
    try {
      const path = await uploadChatImage(client, conversationId, await resizePostImage(file));
      if (!path) setError("imageUpload");
      else await submit("", path);
    } catch {
      setError("imageUpload");
    }
    setUploading(false);
    if (fileInput.current) fileInput.current.value = "";
  }

  async function loadOlder() {
    const first = messages[0];
    if (!first) return;
    const page = await fetchMessages(client, conversationId, { beforeSeq: first.seq });
    addMessages(page);
    setMore(page.length >= CHAT_PAGE_SIZE);
  }

  async function toggleBlock() {
    setConfirmBlock(false);
    if (!otherId) return;
    const ok = iBlocked
      ? await unblockUser(client, userId, otherId)
      : await blockUser(client, userId, otherId);
    if (ok) {
      setIBlocked(!iBlocked);
      await refreshMeta();
    }
  }

  async function report() {
    const ok = await reportConversation(client, conversationId, "inappropriate");
    setInfo(ok ? t("reported") : t("error.network"));
  }

  const lastMineSeq = [...messages].reverse().find((m) => m.sender_id === userId)?.seq;
  const now = new Date();

  return (
    <div
      className="flex flex-col gap-4 outline-none"
      ref={pane}
      tabIndex={-1}
      data-testid="chat-thread"
    >
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/messages" className="text-body font-semibold text-primary lg:hidden">
          ← {t("back")}
        </Link>
        <Heading level={2}>{otherName}</Heading>
        <div className="ml-auto flex gap-2">
          <Button variant="ghost" onPress={() => void report()} testID="report-conversation">
            {t("report")}
          </Button>
          <Button
            variant="ghost"
            onPress={() => (iBlocked ? void toggleBlock() : setConfirmBlock(true))}
            testID="block-toggle"
          >
            {iBlocked ? t("unblock") : t("block")}
          </Button>
        </div>
      </div>
      <ConfirmDialog
        open={confirmBlock}
        title={tm("blockUser.title", { name: otherName || tm("unnamedUser") })}
        description={tm("blockUser.description")}
        confirmLabel={tm("blockUser.confirm")}
        cancelLabel={tm("cancel")}
        onConfirm={() => void toggleBlock()}
        onCancel={() => setConfirmBlock(false)}
      />
      {!online ? (
        <p role="status" className="text-caption text-muted" data-testid="chat-offline">
          {t("offline")}
        </p>
      ) : null}
      <div
        className="flex min-h-[50vh] flex-col gap-2 rounded-card border border-border bg-card p-4 shadow-e1"
        data-testid="message-list"
      >
        {more ? (
          <Button variant="ghost" onPress={() => void loadOlder()}>
            {t("loadOlder")}
          </Button>
        ) : null}
        {messages.length === 0 && queued.length === 0 ? (
          <p className="text-muted">{t("noMessages")}</p>
        ) : null}
        {messages.map((m, i) => {
          const mine = m.sender_id === userId;
          const prev = messages[i - 1];
          const newDay = !prev || dayKey(prev.created_at) !== dayKey(m.created_at);
          const day = newDay ? dayLabel(m.created_at, now, i18n.language) : "";
          return (
            <Fragment key={m.id}>
              {newDay ? (
                <div
                  role="separator"
                  aria-label={day}
                  data-testid="day-separator"
                  className="my-1 self-center rounded-full bg-secondary px-3 py-0.5 text-label text-muted"
                >
                  {day}
                </div>
              ) : null}
              <div
                data-testid="message"
                className={`flex max-w-[80%] flex-col gap-1 rounded-lg px-3 py-2 ${
                  mine
                    ? "self-end bg-primary text-primary-foreground"
                    : "self-start bg-secondary text-secondary-foreground"
                }`}
              >
                {m.image_path ? <ChatImage path={m.image_path} /> : null}
                {m.body ? <span className="whitespace-pre-wrap break-words">{m.body}</span> : null}
                <span className="flex items-center gap-2 self-end text-caption opacity-80">
                  <time
                    dateTime={m.created_at}
                    title={messageTitle(m.created_at, i18n.language)}
                    data-testid="message-time"
                  >
                    {messageTime(m.created_at, i18n.language)}
                  </time>
                  {mine && m.seq === lastMineSeq ? (
                    <span data-testid="receipt">
                      {isReadByOther(m.seq, otherRead) ? t("read") : t("delivered")}
                    </span>
                  ) : null}
                </span>
              </div>
            </Fragment>
          );
        })}
        {queued.map((m) => (
          <div
            key={m.clientId}
            data-testid="message-queued"
            className="max-w-[80%] self-end rounded-lg bg-primary px-3 py-2 text-primary-foreground opacity-60"
          >
            {m.body || t("imageSent")}
            <span className="block text-caption">{t("queued")}</span>
          </div>
        ))}
        <div ref={bottom} />
      </div>
      {error ? (
        <p role="alert" className="text-body text-danger" data-testid="chat-error">
          {t(`error.${error}` as "error.network")}
        </p>
      ) : null}
      {info ? (
        <p role="status" className="text-body text-muted">
          {info}
        </p>
      ) : null}
      {blocked ? <p className="text-body text-muted">{t("blockedBanner")}</p> : null}
      <GlassSurface
        as="form"
        level="regular"
        onSubmit={(e: React.FormEvent) => void onSend(e)}
        className="flex items-end gap-2 rounded-panel p-2"
      >
        <input
          ref={fileInput}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          data-testid="chat-file"
          onChange={(e) => void onPickImage(e.target.files)}
        />
        <Button
          variant="secondary"
          loading={uploading}
          loadingLabel={t("sending")}
          accessibilityLabel={t("attach")}
          onPress={() => fileInput.current?.click()}
          testID="chat-attach"
        >
          📎
        </Button>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={MAX_MESSAGE_BODY}
          placeholder={t("placeholder")}
          aria-label={t("placeholder")}
          data-testid="chat-input"
          rows={1}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void onSend(e as unknown as React.FormEvent);
            }
          }}
          className="min-h-touch flex-1 rounded-md border border-control bg-background px-3 py-2 text-body"
        />
        <Button submit testID="chat-send" disabled={!text.trim()}>
          {t("send")}
        </Button>
      </GlassSurface>
    </div>
  );
}
