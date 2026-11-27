import type { Locale } from "./config";

/**
 * Hook point: called by the language switchers (web + mobile) after the user picks a locale.
 * TODO(M1-06): once Auth exists, persist `locale` to `profiles.locale` for the signed-in user
 * (and read it back on login). Intentionally a no-op until then.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function syncLocaleToProfile(_locale: Locale): Promise<void> {}
