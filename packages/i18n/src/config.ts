import i18next, { type i18n } from "i18next";
import { initReactI18next } from "react-i18next";
import { en } from "./locales/en";
import { vi } from "./locales/vi";

export const LOCALES = ["vi", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "vi";
export const FALLBACK_LOCALE: Locale = "vi";
export const LOCALE_COOKIE = "bsn_locale";
export const LOCALE_STORAGE_KEY = "bsn_locale";
export const TIME_ZONE = "Asia/Ho_Chi_Minh";

export const NAMESPACES = [
  "common",
  "auth",
  "nav",
  "notifications",
  "errors",
  "safety",
  "courts",
  "player",
  "feed",
  "partners",
  "clubs",
  "chat",
  "tournaments",
  "ratings",
  "booking",
  "manage",
  "display",
] as const;
export const DEFAULT_NS = "common";

export const resources = { vi, en } as const;

export function isLocale(value: unknown): value is Locale {
  return value === "vi" || value === "en";
}

/** Anything that is not `en*` falls back to `vi`. */
export function normalizeLocale(tag: string | null | undefined): Locale {
  return tag && /^en([-_]|$)/i.test(tag.trim()) ? "en" : DEFAULT_LOCALE;
}

/** Pick a locale from an ordered list of preferred language tags (first entry wins). */
export function detectLocale(tags: readonly (string | null | undefined)[]): Locale {
  return normalizeLocale(tags.find((t) => t && t.trim()));
}

/** Parse an Accept-Language header; first (highest listed) tag wins. */
export function localeFromAcceptLanguage(header: string | null | undefined): Locale {
  const tags = (header ?? "").split(",").map((p) => p.split(";")[0]?.trim());
  return detectLocale(tags);
}

const baseOptions = {
  resources,
  fallbackLng: FALLBACK_LOCALE,
  supportedLngs: [...LOCALES],
  ns: [...NAMESPACES],
  defaultNS: DEFAULT_NS,
  interpolation: { escapeValue: false },
  initAsync: false,
} as const;

/** Isolated instance (use per request on the server). Not bound to React. */
export function createI18n(locale: Locale): i18n {
  const instance = i18next.createInstance();
  void instance.use(initReactI18next).init({ ...baseOptions, lng: locale });
  return instance;
}
