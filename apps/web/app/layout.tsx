import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { AppShell } from "../components/AppShell";
import { DisplayPrefsSync } from "../components/DisplayPrefs";
import { I18nProvider } from "../components/I18nProvider";
import { PRE_PAINT_SCRIPT } from "../lib/display-prefs";
import { getServerI18n } from "../lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerI18n();
  return { title: t("common:appName"), description: t("common:tagline") };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const { locale } = await getServerI18n();
  return (
    <html lang={locale} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: PRE_PAINT_SCRIPT }} />
      </head>
      <body>
        <DisplayPrefsSync />
        <I18nProvider locale={locale}>
          <AppShell>{children}</AppShell>
        </I18nProvider>
      </body>
    </html>
  );
}
