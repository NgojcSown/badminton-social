"use client";

import { useTranslation } from "@bsn/i18n";
import type { AuthErrorKey } from "@bsn/core";

/** Translators for the auth screens: `t` for plain keys, plus validation and error lookups. */
export function useAuthI18n() {
  const { t, i18n } = useTranslation("auth");
  return {
    t,
    i18n,
    validation: (code: string) => t(`validation.${code}` as "validation.emailInvalid"),
    error: (key: AuthErrorKey) => t(`errors.${key}`),
  };
}
