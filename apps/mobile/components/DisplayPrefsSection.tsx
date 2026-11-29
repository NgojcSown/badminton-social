import { Switch, Text, View } from "react-native";
import { useTranslation } from "@bsn/i18n";
import { useDisplayPrefs } from "@bsn/ui/native";
import { useThemeColors } from "../lib/theme";

function Row({
  label,
  hint,
  value,
  forced,
  onChange,
  testID,
}: {
  label: string;
  hint?: string;
  value: boolean;
  forced: boolean;
  onChange: (v: boolean) => void;
  testID: string;
}) {
  const theme = useThemeColors();
  return (
    <View className="min-h-touch flex-row items-center justify-between gap-3">
      <View className="flex-1">
        <Text className="text-body text-foreground">{label}</Text>
        {hint ? <Text className="text-caption text-muted">{hint}</Text> : null}
      </View>
      <Switch
        value={value}
        disabled={forced}
        onValueChange={onChange}
        testID={testID}
        accessibilityLabel={label}
        trackColor={{ true: theme.primary }}
      />
    </View>
  );
}

/** Settings rows for reduce transparency and reduce motion (on when the OS flag is on, then locked). */
export function DisplayPrefsSection() {
  const { t } = useTranslation("display");
  const p = useDisplayPrefs();
  return (
    <View className="gap-1" testID="display-prefs">
      <Row
        label={t("reduceTransparency")}
        hint={t("reduceTransparencyHint")}
        value={p.reduceTransparency}
        forced={p.osReduceTransparency}
        onChange={p.setReduceTransparency}
        testID="pref-reduce-transparency"
      />
      <Row
        label={t("reduceMotion")}
        value={p.reduceMotion}
        forced={p.osReduceMotion}
        onChange={p.setReduceMotion}
        testID="pref-reduce-motion"
      />
    </View>
  );
}
