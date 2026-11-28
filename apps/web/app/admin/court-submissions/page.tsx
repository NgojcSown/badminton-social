import { fetchIsAdmin, fetchPendingSubmissions } from "@bsn/core";
import { EmptyState, Heading, Screen } from "@bsn/ui/web";
import { SubmissionQueue } from "../../../components/courts/SubmissionQueue";
import { getServerI18n } from "../../../lib/i18n-server";
import { getServerClient } from "../../../lib/supabase/server";

export default async function Page() {
  const { t } = await getServerI18n();
  const client = await getServerClient();
  // Authorization is enforced by RLS and review_court_submission(); this check only shapes the UI.
  if (!(await fetchIsAdmin(client))) {
    return (
      <Screen>
        <EmptyState title={t("courts:forbidden")} />
      </Screen>
    );
  }
  return (
    <Screen>
      <Heading level={1}>{t("courts:submissionsTitle")}</Heading>
      <SubmissionQueue initial={await fetchPendingSubmissions(client)} />
    </Screen>
  );
}
