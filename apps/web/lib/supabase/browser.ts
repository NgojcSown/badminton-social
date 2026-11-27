"use client";

import { createBrowserClient } from "@bsn/core";

let client: ReturnType<typeof createBrowserClient> | undefined;

/** One Supabase browser client per tab (cookie session shared with the server). */
export function getBrowserClient() {
  // Literal env access so Next.js can inline the values into the client bundle.
  client ??= createBrowserClient({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });
  return client;
}
