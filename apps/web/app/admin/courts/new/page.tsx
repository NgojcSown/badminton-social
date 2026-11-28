import { fetchIsAdmin, fetchRegions } from "@bsn/core";
import { EmptyState, Heading, Screen } from "@bsn/ui/web";
import { CourtForm } from "../../../../components/courts/CourtForm";
import { getServerI18n } from "../../../../lib/i18n-server";
import { getServerClient } from "../../../../lib/supabase/server";

export default async function Page() {
  const { t } = await getServerI18n();
  const client = await getServerClient();
  if (!(await fetchIsAdmin(client))) {
    return (
      <Screen>
        <EmptyState title={t("courts:forbidden")} />
      </Screen>
    );
  }
  return (
    <Screen>
      <Heading level={1}>{t("courts:adminNew")}</Heading>
      <CourtForm regions={await fetchRegions(client)} />
    </Screen>
  );
}
