import { createNativeClient } from "@bsn/core";
import { secureStorage } from "./secure-storage";

// Literal env access so Expo can inline the values. Only the anon key is ever used on the client.
export const supabase = createNativeClient(secureStorage, {
  url: process.env.EXPO_PUBLIC_SUPABASE_URL,
  anonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
});
