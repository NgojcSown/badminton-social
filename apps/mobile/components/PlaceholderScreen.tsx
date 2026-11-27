import { EmptyState, Heading, Screen } from "@bsn/ui/native";
import { useTranslation } from "@bsn/i18n";

export function PlaceholderScreen({
  titleKey,
}: {
  titleKey: "feed" | "findPartners" | "clubs" | "courts" | "messages" | "profile";
}) {
  const { t: tNav } = useTranslation("nav");
  const { t: tCommon } = useTranslation("common");
  return (
    <Screen>
      <Heading level={1}>{tNav(titleKey)}</Heading>
      <EmptyState
        title={tCommon("placeholder.title")}
        description={tCommon("placeholder.description")}
      />
    </Screen>
  );
}
