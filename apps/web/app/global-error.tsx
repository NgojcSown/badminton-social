"use client";

import { LOCALE_COOKIE, createI18n, isLocale, localeFromAcceptLanguage } from "@bsn/i18n";

/** Replaces the root layout, so there is no provider or shell: read the locale cookie directly. */
function currentLocale() {
  const saved = document.cookie
    .split("; ")
    .find((c) => c.startsWith(`${LOCALE_COOKIE}=`))
    ?.split("=")[1];
  return isLocale(saved) ? saved : localeFromAcceptLanguage(navigator.language);
}

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const locale = typeof document === "undefined" ? "vi" : currentLocale();
  const i18n = createI18n(locale);
  const t = i18n.t.bind(i18n);
  return (
    <html lang={locale}>
      <body
        style={{ fontFamily: "system-ui, sans-serif", textAlign: "center", padding: "4rem 1rem" }}
      >
        <div role="alert" data-testid="global-error">
          <h1>{t("errors:pageError.title")}</h1>
          <p>{t("errors:pageError.description")}</p>
          <button type="button" onClick={reset} style={{ minHeight: 44, padding: "0 16px" }}>
            {t("errors:pageError.retry")}
          </button>{" "}
          <a
            href="/"
            style={{
              display: "inline-block",
              minHeight: 44,
              lineHeight: "44px",
              padding: "0 16px",
            }}
          >
            {t("errors:pageError.home")}
          </a>
        </div>
      </body>
    </html>
  );
}
