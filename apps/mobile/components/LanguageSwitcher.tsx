import { Pressable, StyleSheet, Text, View } from "react-native";
import { LOCALES, useTranslation } from "@bsn/i18n";
import { setAppLocale } from "../lib/i18n";

export function LanguageSwitcher() {
  const { t, i18n } = useTranslation("common");
  return (
    <View style={styles.row} accessibilityRole="radiogroup">
      <Text>{t("language.label")}:</Text>
      {LOCALES.map((l) => (
        <Pressable
          key={l}
          accessibilityRole="radio"
          accessibilityState={{ selected: i18n.language === l }}
          testID={`language-${l}`}
          onPress={() => void setAppLocale(i18n, l)}
          style={[styles.button, i18n.language === l && styles.active]}
        >
          <Text style={i18n.language === l ? styles.activeText : undefined}>
            {t(`language.${l}`)}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 16 },
  button: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#888",
  },
  active: { backgroundColor: "#0a7", borderColor: "#0a7" },
  activeText: { color: "#fff" },
});
