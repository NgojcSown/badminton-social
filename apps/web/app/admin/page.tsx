import Link from "next/link";
import { countOpenReports, fetchIsAdmin, fetchIsModerator } from "@bsn/core";
import { EmptyState, Heading, Screen } from "@bsn/ui/web";
import { getServerI18n } from "../../lib/i18n-server";
import { getServerClient } from "../../lib/supabase/server";

export default async function Page() {
  const { t } = await getServerI18n();
  const client = await getServerClient();
  // Authorization is enforced by the database; these checks only shape the UI.
  if (!(await fetchIsModerator(client))) {
    return (
      <Screen>
        <EmptyState title={t("safety:forbidden")} />
      </Screen>
    );
  }
  const isAdmin = await fetchIsAdmin(client);
  const open = await countOpenReports(client);
  const links = [
    { href: "/admin/reports", label: t("nav:adminReports"), badge: open },
    ...(isAdmin
      ? [
          { href: "/admin/courts", label: t("nav:adminCourts"), badge: 0 },
          { href: "/admin/court-submissions", label: t("nav:adminSubmissions"), badge: 0 },
          { href: "/admin/payments", label: t("nav:adminPayments"), badge: 0 },
        ]
      : []),
  ];
  return (
    <Screen>
      <Heading level={1}>{t("nav:adminMenu")}</Heading>
      <ul className="flex flex-col gap-3" data-testid="admin-links">
        {links.map((l) => (
          <li key={l.href}>
            <Link
              href={l.href}
              className="flex min-h-touch items-center justify-between rounded-md border border-border p-3 text-body font-semibold text-primary"
            >
              {l.label}
              {l.badge > 0 ? (
                <span className="rounded-full bg-danger px-2 text-caption font-bold text-danger-foreground">
                  {l.badge}
                </span>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
    </Screen>
  );
}
