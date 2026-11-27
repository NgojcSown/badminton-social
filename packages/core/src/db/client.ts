import {
  createBrowserClient as createSsrBrowserClient,
  createServerClient as createSsrServerClient,
  type CookieMethodsServer,
} from "@supabase/ssr";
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
