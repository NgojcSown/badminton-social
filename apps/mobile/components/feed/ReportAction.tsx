import { useState } from "react";
import { Alert, Pressable, Text } from "react-native";
import { REPORT_REASONS, type ReportReason } from "@bsn/core";
import { useTranslation } from "@bsn/i18n";

/** Asks for a reason (native alert with one button per reason), then reports; `onSent` fires on success. */
export function promptReport(
  labels: { title: string; cancel: string; failed: string; reason: (r: ReportReason) => string },
  onReport: (reason: ReportReason) => Promise<boolean>,
  onSent: () => void,
) {
  Alert.alert(labels.title, undefined, [
    ...REPORT_REASONS.map((reason) => ({
      text: labels.reason(reason),
      onPress: () => {
        void onReport(reason).then((ok) => {
          if (ok) onSent();
          else Alert.alert(labels.failed);
        });
      },
    })),
    { text: labels.cancel, style: "cancel" as const },
  ]);
}

/** Report labels from the feed + safety namespaces. */
export function useReportLabels() {
  const { t } = useTranslation("feed");
  const { t: tSafety } = useTranslation("safety");
  return {
    title: t("reportReason"),
    cancel: t("cancel"),
    failed: t("reportFailed"),
    reason: (r: ReportReason) => tSafety(`reason.${r}` as "reason.spam"),
  };
}

/** "Report" link: asks for a reason, then confirms. */
export function ReportAction({
  onReport,
  testID,
}: {
  onReport: (reason: ReportReason) => Promise<boolean>;
  testID: string;
}) {
  const { t } = useTranslation("feed");
  const labels = useReportLabels();
  const [sent, setSent] = useState(false);

  if (sent) return <Text className="text-caption text-muted">{t("reportSent")}</Text>;
  return (
    <Pressable
      accessibilityRole="button"
      testID={testID}
      className="min-h-touch justify-center"
      onPress={() => promptReport(labels, onReport, () => setSent(true))}
    >
      <Text className="text-caption font-semibold text-primary">{t("report")}</Text>
    </Pressable>
  );
}
