import Link from "next/link";
import { countOpenReports, fetchIsModerator } from "@bsn/core";
import type { ReactNode } from "react";
import { getServerI18n } from "../lib/i18n-server";
import { getServerClient } from "../lib/supabase/server";
import { LogoIcon } from "./icons";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { MessageBadge } from "./chat/MessageBadge";
import { NotificationBadge } from "./safety/NotificationBadge";
import { MainNav, MobileNav, type NavEntry } from "./MainNav";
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
  const navItems: NavEntry[] = [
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
  ];
  return (
    <div className="bg-canvas-wash flex min-h-screen flex-col">
      <a
        href="#main"
        data-testid="skip-link"
        className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-3 focus:text-body focus:font-semibold focus:text-primary-foreground"
      >
        {t("nav:skipToContent")}
      </a>
      <header className="pointer-events-none fixed inset-x-0 top-2 z-30 h-16 px-2 sm:px-4">
        <div className="pointer-events-auto relative mx-auto flex h-full max-w-5xl items-center gap-2 px-4 lg:gap-4">
          {/* Glass is a sibling layer, not an ancestor, so menus inside the bar get their own backdrop. */}
          <div aria-hidden="true" className="glass-regular absolute inset-0 -z-10 rounded-full" />
          {/*
           * Never truncate the brand (design direction §10): below lg the logo mark + short name,
           * the mark alone where the 44 px targets would not fit beside the name: under 360 px signed
           * out, under sm signed in (message, bell, avatar and menu need 176 px, so at 375 the menu
           * button was pushed off screen, audit E W5). Unread counts sit on the icon corner, capped at
           * "99+", so they never widen the bar (LG-7). The link keeps the full name.
           */}
          <Link
            href="/feed"
            aria-label={t("common:appName")}
            className="inline-flex min-h-touch shrink-0 items-center gap-2 whitespace-nowrap rounded-full text-lead font-bold text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span
              aria-hidden="true"
              data-testid="brand-logo"
              className="grid size-8 shrink-0 place-items-center rounded-[10px] bg-primary text-primary-foreground"
            >
              <LogoIcon />
            </span>
            <span
              data-testid="brand-name"
              className={`hidden lg:hidden ${user ? "sm:inline" : "min-[360px]:inline"}`}
            >
              {t("common:appShortName")}
            </span>
            <span className="hidden lg:inline">{t("common:appName")}</span>
          </Link>
          {user ? <MainNav navLabel={t("nav:mainNav")} items={navItems} /> : null}
          <div className="ml-auto flex shrink-0 items-center" data-slot="language-switcher">
            {user ? <MessageBadge userId={user.id} label={t("nav:messages")} /> : null}
            {user ? <NotificationBadge userId={user.id} label={t("safety:notifications")} /> : null}
            {user ? (
              <UserMenu name={name} email={user.email} links={accountLinks} />
            ) : (
              <LanguageSwitcher />
            )}
          </div>
          {user ? (
            <MobileNav
              menuLabel={t("nav:menu")}
              closeLabel={t("nav:closeMenu")}
              navLabel={t("nav:mainNav")}
              items={navItems}
            />
          ) : null}
        </div>
      </header>
      <ProfileLocaleSync />
      <main id="main" tabIndex={-1} className="flex-1 pt-20 focus:outline-none">
        {children}
      </main>
    </div>
  );
}
