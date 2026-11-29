"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import {
  LOCALES,
  LOCALE_COOKIE,
  isLocale,
  syncLocaleToProfile,
  useTranslation,
  type Locale,
} from "@bsn/i18n";

const ONE_YEAR = 60 * 60 * 24 * 365;

export function useLocaleChoice() {
  const { i18n } = useTranslation("common");
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const current: Locale = isLocale(i18n.language) ? i18n.language : "vi";

  function choose(locale: Locale) {
    document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
    void syncLocaleToProfile(locale);
    // Re-renders server components with the new cookie, no full page reload.
    startTransition(() => router.refresh());
  }
  return { current, choose, pending };
}

export function LanguageSwitcher() {
  const { t } = useTranslation("common");
  const { current, choose, pending } = useLocaleChoice();

  return (
    <label className="inline-flex min-h-touch items-center gap-2 text-body">
      <span className="hidden sm:inline">{t("language.label")}:</span>
      <select
        value={current}
        disabled={pending}
        onChange={(e) => choose(e.target.value as Locale)}
        data-testid="language-switcher"
        aria-label={t("language.label")}
        className="min-h-touch rounded-input border border-control bg-background px-2 text-foreground"
      >
        {LOCALES.map((l) => (
          <option key={l} value={l}>
            {t(`language.${l}`)}
          </option>
        ))}
      </select>
    </label>
  );
}
