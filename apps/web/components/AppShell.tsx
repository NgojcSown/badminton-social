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
import { SignOutButton } from "./SignOutButton";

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
          {user ? (
            <MainNav
              menuLabel={t("nav:menu")}
              navLabel={t("nav:mainNav")}
              items={[
                { href: "/feed", label: t("nav:feed") },
                { href: "/partners", label: t("nav:findPartners") },
                { href: "/clubs", label: t("nav:clubs") },
                { href: "/tournaments", label: t("nav:tournaments") },
                { href: "/rankings", label: t("nav:rankings") },
                { href: "/courts", label: t("nav:courts") },
                { href: "/bookings", label: t("nav:bookings") },
                ...((ownedCourts ?? 0) > 0 ? [{ href: "/owner", label: t("nav:owner") }] : []),
                { href: "/messages", label: t("nav:messages") },
                { href: "/profile", label: t("nav:profile") },
                ...(isModerator
                  ? [{ href: "/admin", label: t("nav:admin"), badge: openReports }]
                  : []),
              ]}
            />
          ) : null}
          {/* Language switcher slot */}
          <div className="ml-auto flex items-center gap-3" data-slot="language-switcher">
            {user ? <MessageBadge userId={user.id} label={t("nav:messages")} /> : null}
            {user ? <NotificationBadge userId={user.id} label={t("safety:notifications")} /> : null}
            <LanguageSwitcher />
            {user ? <SignOutButton name={name} /> : null}
          </div>
        </div>
      </header>
      <ProfileLocaleSync />
      <main className="flex-1">{children}</main>
    </div>
  );
}
