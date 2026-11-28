import { fetchIsModerator, fetchOpenReports } from "@bsn/core";
import { EmptyState, Heading, Screen } from "@bsn/ui/web";
import { ReportQueue } from "../../../components/safety/ReportQueue";
import { getServerI18n } from "../../../lib/i18n-server";
import { getServerClient } from "../../../lib/supabase/server";

export default async function Page() {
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
  return (
    <Screen>
      <Heading level={1}>{t("safety:adminReports")}</Heading>
      <ReportQueue initial={await fetchOpenReports(client)} />
    </Screen>
  );
}
