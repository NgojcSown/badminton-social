import { fetchIsAdmin } from "@bsn/core";
import { EmptyState, Heading, Screen } from "@bsn/ui/web";
import { Reconciliation } from "../../../components/booking/Reconciliation";
import { getServerI18n } from "../../../lib/i18n-server";
import { getServerClient } from "../../../lib/supabase/server";

export default async function Page() {
  const { t } = await getServerI18n();
  // Authorization is enforced by the database (`reconciliation` refuses non-owners/non-admins); this only shapes the UI.
  if (!(await fetchIsAdmin(await getServerClient()))) {
    return (
      <Screen>
        <EmptyState title={t("safety:forbidden")} />
      </Screen>
    );
  }
  return (
    <Screen>
      <Heading level={1}>{t("booking:recon.title")}</Heading>
      <Reconciliation courtId={null} />
    </Screen>
  );
}
