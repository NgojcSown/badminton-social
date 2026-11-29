"use client";

import { useState } from "react";
import { useTranslation } from "@bsn/i18n";
import { GlassSurface } from "../ui/GlassSurface";

/** Glass share chip for the court hero: Web Share API, falling back to copying the link. */
export function ShareButton({ title }: { title: string }) {
  const { t } = useTranslation("courts");
  const [copied, setCopied] = useState(false);
  async function share() {
    const url = window.location.href;
    if (navigator.share) {
      await navigator.share({ title, url }).catch(() => undefined);
      return;
    }
    await navigator.clipboard?.writeText(url).catch(() => undefined);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  return (
    <GlassSurface level="strong" className="rounded-full">
      <button
        type="button"
        data-testid="court-share"
        onClick={() => void share()}
        className="inline-flex min-h-touch items-center rounded-full px-4 text-body font-semibold text-foreground"
      >
        <span role="status">{copied ? t("shareCopied") : t("share")}</span>
      </button>
    </GlassSurface>
  );
}
