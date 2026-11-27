import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { AppState } from "react-native";
import { fetchProfileLocale, updateProfileLocale, type Session } from "@bsn/core";
import { isLocale, registerProfileLocaleSync, useTranslation } from "@bsn/i18n";
import { setAppLocale } from "./i18n";
import { supabase } from "./supabase";

interface AuthState {
  /** `undefined` while the stored session is being restored. */
  session: Session | null | undefined;
}

const AuthContext = createContext<AuthState>({ session: undefined });

export const useSession = () => useContext(AuthContext).session;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    // Refresh tokens only while the app is in the foreground.
    const appState = AppState.addEventListener("change", (state) => {
      if (state === "active") void supabase.auth.startAutoRefresh();
      else void supabase.auth.stopAutoRefresh();
    });
    void supabase.auth.startAutoRefresh();
    return () => {
      sub.subscription.unsubscribe();
      appState.remove();
      void supabase.auth.stopAutoRefresh();
    };
  }, []);

  return <AuthContext.Provider value={{ session }}>{children}</AuthContext.Provider>;
}

/**
 * Locale <-> profile sync. Applies `profiles.locale` once per signed-in user, and persists language
 * switches to the profile (the switcher calls `syncLocaleToProfile`).
 */
export function AuthLocaleSync() {
  const session = useSession();
  const { i18n } = useTranslation();
  const userId = session?.user.id;

  useEffect(() => {
    registerProfileLocaleSync((locale) => void updateProfileLocale(supabase, locale));
    return () => registerProfileLocaleSync(null);
  }, []);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    void fetchProfileLocale(supabase).then((locale) => {
      if (!cancelled && isLocale(locale) && locale !== i18n.language)
        void setAppLocale(i18n, locale, false);
    });
    return () => {
      cancelled = true;
    };
  }, [userId, i18n]);

  return null;
}
