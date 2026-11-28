import { useState } from "react";
import { Alert, Pressable, Text } from "react-native";
import { REPORT_REASONS, type ReportReason } from "@bsn/core";
import { useTranslation } from "@bsn/i18n";

/** "Report" link: asks for a reason (native alert with one button per reason), then confirms. */
export function ReportAction({
  onReport,
  testID,
}: {
  onReport: (reason: ReportReason) => Promise<boolean>;
  testID: string;
}) {
  const { t } = useTranslation("feed");
  const { t: tSafety } = useTranslation("safety");
  const [sent, setSent] = useState(false);

  if (sent) return <Text className="text-caption text-muted">{t("reportSent")}</Text>;
  return (
    <Pressable
      accessibilityRole="button"
      testID={testID}
      className="min-h-touch justify-center"
      onPress={() =>
        Alert.alert(t("reportReason"), undefined, [
          ...REPORT_REASONS.map((reason) => ({
            text: tSafety(`reason.${reason}` as "reason.spam"),
            onPress: () => {
              void onReport(reason).then((ok) => {
                if (ok) setSent(true);
                else Alert.alert(t("reportFailed"));
              });
            },
          })),
          { text: t("cancel"), style: "cancel" as const },
        ])
      }
    >
      <Text className="text-caption font-semibold text-primary">{t("report")}</Text>
    </Pressable>
  );
}
