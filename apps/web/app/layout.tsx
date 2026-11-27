import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { AppShell } from "../components/AppShell";
import { I18nProvider } from "../components/I18nProvider";
import { getServerI18n } from "../lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerI18n();
  return { title: t("common:appName"), description: t("common:tagline") };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const { locale } = await getServerI18n();
  return (
    <html lang={locale}>
      <body>
        <I18nProvider locale={locale}>
          <AppShell>{children}</AppShell>
        </I18nProvider>
      </body>
    </html>
  );
}
