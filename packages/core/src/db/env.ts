export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

/**
 * Reads the public Supabase URL and anon key from env. The `process.env.X` accesses must stay
 * literal so Next.js and Expo can inline them into client bundles. Only the anon key is ever
 * read here; the service role key must never be used in client code.
 */
export function readSupabaseConfig(override?: Partial<SupabaseConfig>): SupabaseConfig {
  const url =
    override?.url ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.EXPO_PUBLIC_SUPABASE_URL;
  const anonKey =
    override?.anonKey ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error(
      "Missing Supabase config: set NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY " +
        "(web) or EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY (mobile). " +
        "Values come from `pnpm exec supabase status`.",
    );
  }
  return { url, anonKey };
}
