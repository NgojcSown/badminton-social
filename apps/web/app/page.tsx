import { isFeatureEnabled } from "@bsn/core";
import { LanguageSwitcher } from "../components/LanguageSwitcher";
import { getServerI18n } from "../lib/i18n-server";

export default async function HomePage() {
  const { t } = await getServerI18n();
  return (
    <main style={{ padding: 24, fontFamily: "system-ui" }}>
      <h1>{t("common:appName")}</h1>
      <p>{t("common:tagline")}</p>
      <p>{t("common:welcome")}</p>
      <p>{t("common:sharedFlag", { value: String(isFeatureEnabled("sharedFlagsDemo")) })}</p>
      <LanguageSwitcher />
    </main>
  );
}
