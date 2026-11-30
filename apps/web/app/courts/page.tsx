import Link from "next/link";
import { fetchCourts, fetchRegions } from "@bsn/core";
import { EmptyState, Heading, Screen } from "@bsn/ui/web";
import { CourtExplorer } from "../../components/courts/CourtExplorer";
import { getServerI18n } from "../../lib/i18n-server";
import { getServerClient } from "../../lib/supabase/server";

export default async function Page() {
  const { t } = await getServerI18n();
  const client = await getServerClient();
  const [courts, regions] = await Promise.all([fetchCourts(client), fetchRegions(client)]);
  return (
    <Screen>
      {/* Below sm the link sits under the title, its text edge on the title's (W9). */}
      <div className="flex flex-col items-start sm:flex-row sm:items-center sm:justify-between sm:gap-2">
        <Heading level={1}>{t("courts:title")}</Heading>
        <Link
          href="/courts/suggest"
          data-testid="suggest-court-link"
          className="-ml-3 inline-flex min-h-touch items-center whitespace-nowrap rounded-md px-3 text-body font-semibold text-primary sm:ml-0"
        >
          {t("courts:suggestCta")}
        </Link>
      </div>
      {courts.length === 0 ? (
        <EmptyState title={t("courts:empty")} />
      ) : (
        <CourtExplorer courts={courts} regions={regions} />
      )}
    </Screen>
  );
}
