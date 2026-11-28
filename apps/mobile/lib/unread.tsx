import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { AppState } from "react-native";
import {
  fetchUnreadCount,
  fetchUnreadMessageTotal,
  subscribeToInbox,
  subscribeToNotifications,
} from "@bsn/core";
import { useSession } from "./auth";
import { onUnreadChanged } from "./nav-badge";
import { supabase } from "./supabase";

type Unread = { notifications: number; messages: number };
const UnreadContext = createContext<Unread>({ notifications: 0, messages: 0 });

/** Live unread counts for the bell and the Messages tab. Refetches on Realtime events, app foreground and `emitUnreadChanged`. */
export function UnreadProvider({ children }: { children: React.ReactNode }) {
  const userId = useSession()?.user.id;
  const [counts, setCounts] = useState<Unread>({ notifications: 0, messages: 0 });

  const refresh = useCallback(() => {
    void Promise.all([fetchUnreadCount(supabase), fetchUnreadMessageTotal(supabase)])
      .then(([notifications, messages]) => setCounts({ notifications, messages }))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!userId) return;
    refresh();
    const offNotifications = subscribeToNotifications(supabase, userId, refresh);
    const offInbox = subscribeToInbox(supabase, userId, refresh);
    const offBus = onUnreadChanged(refresh);
    const appState = AppState.addEventListener("change", (s) => s === "active" && refresh());
    return () => {
      offNotifications();
      offInbox();
      offBus();
      appState.remove();
    };
  }, [userId, refresh]);

  const value = useMemo(() => counts, [counts]);
  return <UnreadContext.Provider value={value}>{children}</UnreadContext.Provider>;
}

export function useUnread(): Unread {
  return useContext(UnreadContext);
}
