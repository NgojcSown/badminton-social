import {
  createBrowserClient as createSsrBrowserClient,
  createServerClient as createSsrServerClient,
  type CookieMethodsServer,
} from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { readSupabaseConfig, type SupabaseConfig } from "./env";
import type { Database } from "./types";

/** Supabase client for browser code (cookie-based session). */
export function createBrowserClient(config?: Partial<SupabaseConfig>) {
  const { url, anonKey } = readSupabaseConfig(config);
  return createSsrBrowserClient<Database>(url, anonKey);
}

/** Supabase client for server code (Next.js route handlers, server components). Pass the framework's cookie adapter. */
export function createServerClient(cookies: CookieMethodsServer, config?: Partial<SupabaseConfig>) {
  const { url, anonKey } = readSupabaseConfig(config);
  return createSsrServerClient<Database>(url, anonKey, { cookies });
}

/** Minimal async key-value storage (expo-secure-store adapter, AsyncStorage, ...). */
export interface AuthStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

/**
 * Supabase client for React Native. The session is persisted through `storage` (use a SecureStore
 * adapter); URL sessions are not auto-detected because email links are handled by an explicit route.
 */
export function createNativeClient(storage: AuthStorage, config?: Partial<SupabaseConfig>) {
  const { url, anonKey } = readSupabaseConfig(config);
  return createClient<Database>(url, anonKey, {
    auth: {
      storage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  });
}
