import type { Locale } from "./config";

export type ProfileLocaleSync = (locale: Locale) => Promise<void> | void;

let handler: ProfileLocaleSync | null = null;

/**
 * Each app registers how to persist the locale (it owns the Supabase client). Keeps `@bsn/i18n`
 * free of a database dependency. Pass `null` to unregister.
 */
export function registerProfileLocaleSync(fn: ProfileLocaleSync | null): void {
  handler = fn;
}

/**
 * Called by the language switchers after the user picks a locale. Persists `profiles.locale` for the
 * signed-in user via the registered handler; a no-op when nothing is registered or nobody is signed in.
 * Never throws: a failed sync must not break switching the UI language.
 */
export async function syncLocaleToProfile(locale: Locale): Promise<void> {
  try {
    await handler?.(locale);
  } catch {
    // Best effort: the local choice (cookie / storage) already applies.
  }
}
