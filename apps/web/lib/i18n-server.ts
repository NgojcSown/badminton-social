import { cookies, headers } from "next/headers";
import {
  LOCALE_COOKIE,
  createI18n,
  isLocale,
  localeFromAcceptLanguage,
  type Locale,
} from "@bsn/i18n";

/** Cookie wins; on first visit fall back to the browser's Accept-Language (non-`en*` → vi). */
export async function getLocale(): Promise<Locale> {
  const saved = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (isLocale(saved)) return saved;
  return localeFromAcceptLanguage((await headers()).get("accept-language"));
}

/** Server-component translations. Fresh instance per call, so no state leaks between requests. */
export async function getServerI18n() {
  const locale = await getLocale();
  const i18n = createI18n(locale);
  return { locale, i18n, t: i18n.t.bind(i18n) };
}
