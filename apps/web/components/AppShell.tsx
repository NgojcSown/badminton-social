import Link from "next/link";
import { countOpenReports, fetchIsModerator } from "@bsn/core";
import type { ReactNode } from "react";
import { getServerI18n } from "../lib/i18n-server";
import { getServerClient } from "../lib/supabase/server";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { MessageBadge } from "./chat/MessageBadge";
import { NotificationBadge } from "./safety/NotificationBadge";
import { MainNav } from "./MainNav";
import { ProfileLocaleSync } from "./ProfileLocaleSync";
import { UserMenu } from "./UserMenu";

export async function AppShell({ children }: { children: ReactNode }) {
  const { t } = await getServerI18n();
  const supabase = await getServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { count: ownedCourts } = user
    ? await supabase
        .from("courts")
        .select("id", { count: "exact", head: true })
        .eq("owner_id", user.id)
    : { count: 0 };
  const isModerator = user ? await fetchIsModerator(supabase) : false;
  const openReports = isModerator ? await countOpenReports(supabase) : 0;
  const name = (user?.user_metadata?.display_name as string | undefined) ?? user?.email ?? "";
  const accountLinks = [
    { href: "/profile", label: t("nav:profile"), testID: "menu-profile" },
    { href: "/bookings", label: t("nav:bookings"), testID: "menu-bookings" },
    ...((ownedCourts ?? 0) > 0 ? [{ href: "/owner", label: t("nav:owner") }] : []),
    ...(isModerator
      ? [
          {
            href: "/admin",
            label: openReports > 0 ? `${t("nav:admin")} (${openReports})` : t("nav:admin"),
            testID: "menu-admin",
          },
        ]
      : []),
  ];
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        data-testid="skip-link"
        className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-3 focus:text-body focus:font-semibold focus:text-primary-foreground"
      >
        {t("nav:skipToContent")}
      </a>
      <header className="relative h-16 shrink-0 border-b border-border bg-surface">
        <div className="mx-auto flex h-full max-w-5xl items-center gap-2 px-4 lg:gap-4">
          <Link
            href="/feed"
            className="inline-flex min-h-touch min-w-0 items-center truncate text-lead font-bold text-primary"
          >
            <span className="truncate">{t("common:appName")}</span>
          </Link>
          {user ? (
            <MainNav
              menuLabel={t("nav:menu")}
              closeLabel={t("nav:closeMenu")}
              navLabel={t("nav:mainNav")}
              items={[
                { href: "/feed", label: t("nav:feed") },
                { href: "/partners", label: t("nav:findShort") },
                { href: "/clubs", label: t("nav:clubs") },
                { href: "/courts", label: t("nav:courts") },
                {
                  label: t("nav:compete"),
                  children: [
                    { href: "/tournaments", label: t("nav:tournaments") },
                    { href: "/rankings", label: t("nav:rankings") },
                  ],
                },
              ]}
            />
          ) : null}
          <div className="ml-auto flex shrink-0 items-center" data-slot="language-switcher">
            {user ? <MessageBadge userId={user.id} label={t("nav:messages")} /> : null}
            {user ? <NotificationBadge userId={user.id} label={t("safety:notifications")} /> : null}
            {user ? <UserMenu name={name} links={accountLinks} /> : <LanguageSwitcher />}
          </div>
        </div>
      </header>
      <ProfileLocaleSync />
      <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
        {children}
      </main>
    </div>
  );
}
