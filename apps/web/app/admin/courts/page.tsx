import Link from "next/link";
import { fetchCourts, fetchIsAdmin, fetchRegions } from "@bsn/core";
import { EmptyState, Heading, Screen } from "@bsn/ui/web";
import { AdminCourtList } from "../../../components/courts/AdminCourtList";
import { getServerI18n } from "../../../lib/i18n-server";
import { getServerClient } from "../../../lib/supabase/server";

export default async function Page() {
  const { t } = await getServerI18n();
  const client = await getServerClient();
  // Authorization is enforced by RLS; this check only shapes the UI.
  if (!(await fetchIsAdmin(client))) {
    return (
      <Screen>
        <EmptyState title={t("courts:forbidden")} />
      </Screen>
    );
  }
  return (
    <Screen>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Heading level={1}>{t("courts:adminTitle")}</Heading>
        <Link
          href="/admin/court-submissions"
          data-testid="submissions-link"
          // -mx-3: the text, not the padded box, lines up with the heading when the row wraps (W14).
          className="-mx-3 inline-flex min-h-touch items-center rounded-md px-3 text-body font-semibold text-primary"
        >
          {t("courts:submissionsTitle")}
        </Link>
        <Link
          href="/admin/courts/new"
          className="inline-flex min-h-touch items-center rounded-md bg-primary px-4 text-body font-semibold text-primary-foreground"
        >
          {t("courts:adminNew")}
        </Link>
      </div>
      <AdminCourtList initial={await fetchCourts(client)} regions={await fetchRegions(client)} />
    </Screen>
  );
}
