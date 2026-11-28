import { fetchRegions } from "@bsn/core";
import { Heading, Screen } from "@bsn/ui/web";
import { SuggestCourtForm } from "../../../components/courts/SuggestCourtForm";
import { getServerI18n } from "../../../lib/i18n-server";
import { getServerClient } from "../../../lib/supabase/server";

export default async function Page() {
  const { t } = await getServerI18n();
  const regions = await fetchRegions(await getServerClient());
  return (
    <Screen>
      <Heading level={1}>{t("courts:suggestTitle")}</Heading>
      <SuggestCourtForm regions={regions} />
    </Screen>
  );
}
