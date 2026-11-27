import { EmptyState, Heading, Screen } from "@bsn/ui/web";
import { getServerI18n } from "../lib/i18n-server";

export async function PlaceholderPage({ titleKey }: { titleKey: string }) {
  const { t } = await getServerI18n();
  return (
    <Screen>
      <Heading level={1}>{t(titleKey as "nav:feed")}</Heading>
      <EmptyState
        title={t("common:placeholder.title")}
        description={t("common:placeholder.description")}
      />
    </Screen>
  );
}
