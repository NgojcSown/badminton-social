import AsyncStorage from "@react-native-async-storage/async-storage";
import { getLocales } from "expo-localization";
import { useEffect, useState, type ReactNode } from "react";
import {
  I18nextProvider,
  LOCALE_STORAGE_KEY,
  createI18n,
  detectLocale,
  isLocale,
  syncLocaleToProfile,
  type I18nInstance,
  type Locale,
} from "@bsn/i18n";

/** Saved choice wins; first launch falls back to the device language (non-`en*` → vi). */
async function resolveInitialLocale(): Promise<Locale> {
  try {
    const saved = await AsyncStorage.getItem(LOCALE_STORAGE_KEY);
    if (isLocale(saved)) return saved;
  } catch {
    // Storage unavailable: fall through to device detection.
  }
  return detectLocale(getLocales().map((l) => l.languageTag));
}

/** `syncProfile` is false when the locale came from the profile itself (nothing to write back). */
export async function setAppLocale(
  i18n: I18nInstance,
  locale: Locale,
  syncProfile = true,
): Promise<void> {
  await i18n.changeLanguage(locale);
  try {
    await AsyncStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch (err) {
    // The switch already applied; a storage failure must not block it.
    console.warn("Could not persist locale", err);
  }
  if (syncProfile) void syncLocaleToProfile(locale);
}

export function AppI18nProvider({ children }: { children: ReactNode }) {
  const [i18n, setI18n] = useState<I18nInstance | null>(null);
  useEffect(() => {
    void resolveInitialLocale().then((locale) => setI18n(createI18n(locale)));
  }, []);
  if (!i18n) return null;
  return <I18nextProvider i18n={i18n}>{children}</I18nextProvider>;
}
