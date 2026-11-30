import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MoreIcon } from "../../components/MoreIcon";
import {
  Alert,
  AppState,
  FlatList,
  Image,
  Keyboard,
  type KeyboardEvent,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Stack, useLocalSearchParams } from "expo-router";
import {
  CHAT_PAGE_SIZE,
  MAX_MESSAGE_BODY,
  blockUser,
  chatImageUrl,
  createOutbox,
  fetchConversation,
  fetchConversations,
  fetchMessages,
  isConversationMember,
  isReadByOther,
  markConversationRead,
  mergeMessages,
  reportConversation,
  sendMessage,
  subscribeToConversation,
  unblockUser,
  validateMessage,
  type ChatErrorKind,
  type ConversationRow,
  type MessageRow,
  type OutgoingMessage,
} from "@bsn/core";
import { newId } from "@bsn/core";
import { Button, GlassView } from "@bsn/ui/native";
import { useTranslation } from "@bsn/i18n";
import { useSession } from "../../lib/auth";
import { pickAndUploadChatImage } from "../../lib/chat-images";
import { supabase } from "../../lib/supabase";

type UiError = ChatErrorKind | "imageType" | "imageSize" | "imageUpload";

function ChatImage({ path }: { path: string }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    void chatImageUrl(supabase, path).then((u) => live && setSrc(u));
    return () => {
      live = false;
    };
  }, [path]);
  return src ? <Image source={{ uri: src }} className="h-48 w-48 rounded-md" /> : null;
}

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation("chat");
  const userId = useSession()?.user.id ?? null;
  const [conv, setConv] = useState<ConversationRow | null>(null);
  // "none": unknown id or not a participant; the chat RPCs would answer 403, so show not found.
  const [access, setAccess] = useState<"loading" | "member" | "none">("loading");
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [queued, setQueued] = useState<OutgoingMessage[]>([]);
  const [blocked, setBlocked] = useState(false);
  const [iBlocked, setIBlocked] = useState(false);
  const [more, setMore] = useState(false);
  const [text, setText] = useState("");
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  // KeyboardAvoidingView mis-measures under the stack header and left the composer behind the
  // iOS keyboard, so pad by the real keyboard height instead (Android resizes the window itself).
  useEffect(() => {
    if (Platform.OS !== "ios") return;
    const onShow = (e: KeyboardEvent) => setKeyboardHeight(Math.max(0, e.endCoordinates.height));
    const subs = [
      Keyboard.addListener("keyboardWillShow", onShow),
      Keyboard.addListener("keyboardDidShow", onShow),
      Keyboard.addListener("keyboardWillHide", () => setKeyboardHeight(0)),
      Keyboard.addListener("keyboardDidHide", () => setKeyboardHeight(0)),
    ];
    return () => subs.forEach((sub) => sub.remove());
  }, []);
  const [error, setError] = useState<UiError | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const lastSeq = useRef(0);

  const outbox = useMemo(() => createOutbox(AsyncStorage, (m) => sendMessage(supabase, m)), []);
  const otherId = conv && userId ? (conv.user_a === userId ? conv.user_b : conv.user_a) : null;
  const otherRead = conv ? (conv.user_a === userId ? conv.b_read_seq : conv.a_read_seq) : 0;

  const addMessages = useCallback((rows: MessageRow[]) => {
    setMessages((prev) => mergeMessages(prev, rows));
    for (const r of rows) lastSeq.current = Math.max(lastSeq.current, r.seq);
  }, []);

  const flush = useCallback(async () => {
    const r = await outbox.flush();
    if (r.sent.length) addMessages(r.sent);
    if (r.failed[0]) setError(r.failed[0].error);
    setQueued(await outbox.pending());
  }, [outbox, addMessages]);

  const refreshMeta = useCallback(async () => {
    const me = (await fetchConversations(supabase)).find((c) => c.id === id);
    if (me) setBlocked(me.blocked);
  }, [id]);

  useEffect(() => {
    if (!userId) return;
    let live = true;
    setAccess("loading");
    void fetchConversation(supabase, id).then((c) => {
      if (!live) return;
      setConv(c);
      setAccess(isConversationMember(c, userId) ? "member" : "none");
    });
    return () => {
      live = false;
    };
  }, [id, userId]);

  useEffect(() => {
    if (!userId || access !== "member") return;
    let live = true;
    void refreshMeta();
    void (async () => {
      const page = await fetchMessages(supabase, id);
      if (!live) return;
      addMessages(page);
      setMore(page.length >= CHAT_PAGE_SIZE);
      void markConversationRead(supabase, id);
    })();
    const catchUp = (reconnect: boolean) => {
      if (reconnect && lastSeq.current > 0) {
        void fetchMessages(supabase, id, { afterSeq: lastSeq.current }).then((rows) => {
          addMessages(rows);
          if (rows.length) void markConversationRead(supabase, id);
        });
      }
      void flush();
    };
    const unsub = subscribeToConversation(supabase, id, {
      onMessage: (row) => {
        addMessages([row]);
        if (row.sender_id !== userId) void markConversationRead(supabase, id);
      },
      onConversation: setConv,
      onConnected: catchUp,
    });
    const appState = AppState.addEventListener("change", (s) => {
      if (s === "active") catchUp(true);
    });
    void outbox.pending().then((q) => live && setQueued(q));
    return () => {
      live = false;
      unsub();
      appState.remove();
    };
  }, [id, userId, access, addMessages, flush, refreshMeta, outbox]);

  useEffect(() => {
    if (!userId || !otherId) return;
    void supabase
      .from("user_blocks")
      .select("blocked_id")
      .eq("blocker_id", userId)
      .eq("blocked_id", otherId)
      .then(({ data }) => setIBlocked((data?.length ?? 0) > 0));
  }, [userId, otherId]);

  if (!userId || access === "loading") return null;
  if (access === "none") {
    return (
      <Text testID="chat-not-found" className="p-4 text-body text-muted">
        {t("notFound")}
      </Text>
    );
  }

  async function submit(body: string, imagePath: string | null) {
    setError(null);
    await outbox.enqueue({
      clientId: newId(),
      conversationId: id,
      body: body.trim(),
      imagePath,
    });
    setQueued(await outbox.pending());
    await flush();
  }

  async function onSend() {
    if (validateMessage(text, false)) return;
    const body = text;
    setText("");
    await submit(body, null);
  }

  async function onAttach() {
    setError(null);
    setUploading(true);
    const r = await pickAndUploadChatImage(id);
    setUploading(false);
    if (r.ok) await submit("", r.path);
    else if (r.reason === "type") setError("imageType");
    else if (r.reason === "size") setError("imageSize");
    else if (r.reason === "upload") setError("imageUpload");
  }

  async function loadOlder() {
    const first = messages[0];
    if (!first) return;
    const page = await fetchMessages(supabase, id, { beforeSeq: first.seq });
    addMessages(page);
    setMore(page.length >= CHAT_PAGE_SIZE);
  }

  async function toggleBlock() {
    if (!otherId || !userId) return;
    const ok = iBlocked
      ? await unblockUser(supabase, userId, otherId)
      : await blockUser(supabase, userId, otherId);
    if (ok) {
      setIBlocked(!iBlocked);
      await refreshMeta();
    }
  }

  function openMenu() {
    Alert.alert(t("moreActions"), undefined, [
      {
        text: t("report"),
        onPress: () =>
          void reportConversation(supabase, id, "inappropriate").then((ok) =>
            setInfo(ok ? t("reported") : t("error.network")),
          ),
      },
      { text: iBlocked ? t("unblock") : t("block"), onPress: () => void toggleBlock() },
      { text: t("cancel"), style: "cancel" },
    ]);
  }

  const lastMineSeq = [...messages].reverse().find((m) => m.sender_id === userId)?.seq;
  type Item = { key: string; msg?: MessageRow; queued?: OutgoingMessage };
  const items: Item[] = [
    ...messages.map((m) => ({ key: m.id, msg: m })),
    ...queued.map((q) => ({ key: q.clientId, queued: q })),
  ];

  return (
    <View className="flex-1 bg-canvas" style={{ paddingBottom: keyboardHeight }}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable
              testID="chat-menu"
              accessibilityRole="button"
              accessibilityLabel={t("moreActions")}
              onPress={openMenu}
              className="min-h-touch min-w-touch items-center justify-center"
            >
              <MoreIcon />
            </Pressable>
          ),
        }}
      />
      <FlatList
        className="flex-1"
        contentContainerClassName="gap-2 p-4"
        data={items}
        keyExtractor={(i) => i.key}
        ListHeaderComponent={
          more ? (
            <Button variant="ghost" onPress={() => void loadOlder()}>
              {t("loadOlder")}
            </Button>
          ) : undefined
        }
        ListEmptyComponent={<Text className="text-muted">{t("noMessages")}</Text>}
        renderItem={({ item }) => {
          if (item.queued) {
            return (
              <View
                testID="message-queued"
                className="max-w-[80%] self-end rounded-card bg-primary px-3 py-2 opacity-60"
              >
                <Text className="text-primary-foreground">
                  {item.queued.body || t("imageSent")}
                </Text>
                <Text className="text-caption text-primary-foreground">{t("queued")}</Text>
              </View>
            );
          }
          const m = item.msg!;
          const mine = m.sender_id === userId;
          return (
            <View
              testID="message"
              className={`max-w-[80%] gap-1 rounded-card px-3 py-2 ${mine ? "self-end bg-primary" : "self-start border border-border bg-card"}`}
            >
              {m.image_path ? <ChatImage path={m.image_path} /> : null}
              {m.body ? (
                <Text className={mine ? "text-primary-foreground" : "text-foreground"}>
                  {m.body}
                </Text>
              ) : null}
              {mine && m.seq === lastMineSeq ? (
                <Text testID="receipt" className="self-end text-caption text-primary-foreground">
                  {isReadByOther(m.seq, otherRead) ? t("read") : t("delivered")}
                </Text>
              ) : null}
            </View>
          );
        }}
      />
      {error ? (
        <Text accessibilityRole="alert" testID="chat-error" className="px-4 text-body text-danger">
          {t(`error.${error}` as "error.network")}
        </Text>
      ) : null}
      {info ? <Text className="px-4 text-body text-muted">{info}</Text> : null}
      {blocked || iBlocked ? (
        <View
          testID="blocked-banner"
          accessibilityRole="alert"
          className="gap-1 border-t border-border bg-secondary p-4"
        >
          <Text className="text-body text-foreground">
            {iBlocked ? t("blockedByMeBanner") : t("blockedBanner")}
          </Text>
          {iBlocked ? (
            <Button variant="secondary" testID="unblock" onPress={() => void toggleBlock()}>
              {t("unblock")}
            </Button>
          ) : null}
        </View>
      ) : (
        <GlassView level="strong" radius="none" style={{ borderTopWidth: 1 }}>
          <View className="flex-row items-end gap-2 p-3">
            <Button
              variant="secondary"
              loading={uploading}
              loadingLabel={t("sending")}
              accessibilityLabel={t("attach")}
              onPress={() => void onAttach()}
              testID="chat-attach"
            >
              📎
            </Button>
            <TextInput
              testID="chat-input"
              value={text}
              onChangeText={setText}
              maxLength={MAX_MESSAGE_BODY}
              multiline
              placeholder={t("placeholder")}
              accessibilityLabel={t("placeholder")}
              className="min-h-touch flex-1 rounded-input border border-control bg-card px-3 text-body text-foreground"
            />
            <Button testID="chat-send" disabled={!text.trim()} onPress={() => void onSend()}>
              {t("send")}
            </Button>
          </View>
        </GlassView>
      )}
    </View>
  );
}
