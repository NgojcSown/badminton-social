"use client";

import { useEffect } from "react";
import { updateProfileLocale } from "@bsn/core";
import { registerProfileLocaleSync } from "@bsn/i18n";
import { getBrowserClient } from "../lib/supabase/browser";

/** Registers how the language switcher persists the choice to `profiles.locale` (signed-in users only). */
export function ProfileLocaleSync() {
  useEffect(() => {
    registerProfileLocaleSync((locale) => void updateProfileLocale(getBrowserClient(), locale));
    return () => registerProfileLocaleSync(null);
  }, []);
  return null;
}
