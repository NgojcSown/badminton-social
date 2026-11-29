import Link from "next/link";
import { fetchIsModerator, fetchReportCards } from "@bsn/core";
import { EmptyState, Heading, Screen } from "@bsn/ui/web";
import { ReportQueue } from "../../../components/safety/ReportQueue";
import { getServerI18n } from "../../../lib/i18n-server";
import { getServerClient } from "../../../lib/supabase/server";

export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { t } = await getServerI18n();
  const client = await getServerClient();
  // Authorization is enforced by the database (RLS + moderate()); this check only shapes the UI.
  if (!(await fetchIsModerator(client))) {
    return (
      <Screen>
        <EmptyState title={t("safety:forbidden")} />
      </Screen>
    );
  }
  const tab = (await searchParams).tab === "done" ? "done" : "open";
  const tabs = [
    { key: "open", href: "/admin/reports", label: t("safety:tabOpen") },
    { key: "done", href: "/admin/reports?tab=done", label: t("safety:tabDone") },
  ] as const;
  return (
    <Screen>
      <Heading level={1}>{t("safety:adminReports")}</Heading>
      <nav
        aria-label={t("safety:tabsLabel")}
        className="inline-flex gap-1 self-start rounded-full border border-border bg-card p-1"
      >
        {tabs.map((x) => (
          <Link
            key={x.key}
            href={x.href}
            data-testid={`tab-${x.key}`}
            aria-current={tab === x.key ? "page" : undefined}
            className={`inline-flex min-h-touch items-center rounded-full px-4 text-label font-semibold ${tab === x.key ? "bg-primary text-primary-foreground" : "text-foreground"}`}
          >
            {x.label}
          </Link>
        ))}
      </nav>
      <ReportQueue key={tab} tab={tab} initial={await fetchReportCards(client, tab)} />
    </Screen>
  );
}
