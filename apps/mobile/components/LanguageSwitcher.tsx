import { Pressable, Text, View } from "react-native";
import { LOCALES, useTranslation } from "@bsn/i18n";
import { setAppLocale } from "../lib/i18n";

export function LanguageSwitcher() {
  const { t, i18n } = useTranslation("common");
  return (
    <View className="mt-4 flex-row items-center gap-2" accessibilityRole="radiogroup">
      <Text className="text-body text-foreground">{t("language.label")}:</Text>
      {LOCALES.map((l) => {
        const active = i18n.language === l;
        return (
          <Pressable
            key={l}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
            testID={`language-${l}`}
            onPress={() => void setAppLocale(i18n, l)}
            className={`min-h-touch justify-center rounded-full border px-4 ${active ? "border-primary bg-primary" : "border-control bg-card"}`}
          >
            <Text
              className={`text-body font-semibold ${active ? "text-primary-foreground" : "text-foreground"}`}
            >
              {t(`language.${l}`)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
