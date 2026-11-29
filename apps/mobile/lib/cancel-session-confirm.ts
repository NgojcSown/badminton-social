type T = (key: string, opts?: Record<string, unknown>) => string;

export type AlertButton = {
  text: string;
  style: "cancel" | "destructive";
  onPress?: () => void;
};

/**
 * Arguments for the `Alert.alert` shown before a host cancels a session (same `manage` strings as
 * the web ConfirmDialog). Only the destructive button runs `onConfirm`.
 */
export function cancelSessionConfirm(
  t: T,
  name: string,
  onConfirm: () => void,
): { title: string; message: string; buttons: AlertButton[] } {
  return {
    title: t("cancelSession.title", { name }),
    message: t("cancelSession.description"),
    buttons: [
      { text: t("cancelSession.keep"), style: "cancel" },
      { text: t("cancelSession.confirm"), style: "destructive", onPress: onConfirm },
    ],
  };
}
