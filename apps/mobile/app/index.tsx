import { isFeatureEnabled } from "@bsn/core";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "@bsn/i18n";
import { LanguageSwitcher } from "../components/LanguageSwitcher";

export default function HomeScreen() {
  const { t } = useTranslation("common");
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t("appName")}</Text>
      <Text>{t("tagline")}</Text>
      <Text>{t("welcome")}</Text>
      <Text>{t("sharedFlag", { value: String(isFeatureEnabled("sharedFlagsDemo")) })}</Text>
      <LanguageSwitcher />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  title: { fontSize: 24, fontWeight: "bold", marginBottom: 8 },
});
