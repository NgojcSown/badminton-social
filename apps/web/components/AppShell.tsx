import Link from "next/link";
import type { ReactNode } from "react";
import { getServerI18n } from "../lib/i18n-server";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { MainNav } from "./MainNav";

export async function AppShell({ children }: { children: ReactNode }) {
  const { t } = await getServerI18n();
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2">
          <Link
            href="/feed"
            className="inline-flex min-h-touch items-center text-lead font-bold text-primary"
          >
            {t("common:appName")}
          </Link>
          <MainNav
            menuLabel={t("nav:menu")}
            navLabel={t("nav:mainNav")}
            items={[
              { href: "/feed", label: t("nav:feed") },
              { href: "/partners", label: t("nav:findPartners") },
              { href: "/clubs", label: t("nav:clubs") },
              { href: "/courts", label: t("nav:courts") },
              { href: "/messages", label: t("nav:messages") },
              { href: "/profile", label: t("nav:profile") },
            ]}
          />
          {/* Language switcher slot */}
          <div className="ml-auto" data-slot="language-switcher">
            <LanguageSwitcher />
          </div>
        </div>
      </header>
      <main className="flex-1">{children}</main>
    </div>
  );
}
