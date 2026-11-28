import { notFound } from "next/navigation";
import { fetchCourt, fetchIsAdmin, fetchRegions } from "@bsn/core";
import { EmptyState, Heading, Screen } from "@bsn/ui/web";
import { CourtForm } from "../../../../components/courts/CourtForm";
import { getServerI18n } from "../../../../lib/i18n-server";
import { getServerClient } from "../../../../lib/supabase/server";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { t } = await getServerI18n();
  const client = await getServerClient();
  if (!(await fetchIsAdmin(client))) {
    return (
      <Screen>
        <EmptyState title={t("courts:forbidden")} />
      </Screen>
    );
  }
  const court = await fetchCourt(client, id);
  if (!court) notFound();
  return (
    <Screen>
      <Heading level={1}>{t("courts:adminEdit")}</Heading>
      <CourtForm court={court} regions={await fetchRegions(client)} />
    </Screen>
  );
}
