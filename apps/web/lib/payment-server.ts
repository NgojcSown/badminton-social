// Server-side helpers of the MOCK payment sandbox (never imported by client components).
const LOCAL_DEV_SECRET = "local-sandbox-webhook-secret";

/** Same rule as the Edge Function: the built-in dev secret is only valid against a local Supabase stack. */
export function webhookSecret(
  env: Record<string, string | undefined> = process.env,
): string | null {
  if (env.PAYMENT_WEBHOOK_SECRET) return env.PAYMENT_WEBHOOK_SECRET;
  const url = env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  return /^https?:\/\/(localhost|127\.0\.0\.1|kong)(:|\/|$)/.test(url) ? LOCAL_DEV_SECRET : null;
}
