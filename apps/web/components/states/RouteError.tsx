"use client";

import Link from "next/link";
import { useTranslation } from "@bsn/i18n";

export function RouteError({ reset }: { reset: () => void }) {
  const { t } = useTranslation("errors");
  return (
    <div
      role="alert"
      data-testid="route-error"
      className="mx-auto flex w-full max-w-xl flex-col items-center gap-4 px-4 py-16 text-center"
    >
      <h1 className="text-h2 font-bold">{t("pageError.title")}</h1>
      <p className="text-body text-muted-foreground">{t("pageError.description")}</p>
      <div className="flex flex-wrap justify-center gap-3">
        <button
          type="button"
          data-testid="route-error-retry"
          onClick={reset}
          className="min-h-touch rounded-md bg-primary px-4 text-body font-semibold text-primary-foreground"
        >
          {t("pageError.retry")}
        </button>
        <Link
          href="/"
          data-testid="route-error-home"
          className="inline-flex min-h-touch items-center rounded-md px-4 text-body font-semibold text-primary"
        >
          {t("pageError.home")}
        </Link>
      </div>
    </div>
  );
}
