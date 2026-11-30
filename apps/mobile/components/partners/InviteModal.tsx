import { useEffect, useState } from "react";
import { Modal, Text, TextInput, View } from "react-native";
import { INVITE_MESSAGE_MAX } from "@bsn/core";
import { Button } from "@bsn/ui/native";
import { useTranslation } from "@bsn/i18n";

/** Confirm sheet before an invite goes out: names the player, takes an optional message. */
export function InviteModal({
  name,
  visible,
  onSend,
  onClose,
}: {
  name: string;
  visible: boolean;
  onSend: (message: string) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation("partners");
  const { t: tFeed } = useTranslation("feed");
  const [message, setMessage] = useState("");
  useEffect(() => {
    if (visible) setMessage("");
  }, [visible]);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 items-center justify-center bg-black/50 p-4">
        <View
          className="w-full max-w-md gap-3 rounded-lg bg-background p-4"
          accessibilityViewIsModal
          testID="invite-modal"
        >
          <Text accessibilityRole="header" className="text-h3 font-bold text-foreground">
            {t("inviteTo", { name })}
          </Text>
          <TextInput
            value={message}
            onChangeText={setMessage}
            maxLength={INVITE_MESSAGE_MAX}
            multiline
            placeholder={t("inviteMessage")}
            accessibilityLabel={t("inviteMessage")}
            testID="invite-message"
            className="min-h-touch rounded-md border border-border bg-background px-2 text-body text-foreground"
          />
          <View className="flex-row justify-end gap-2">
            <Button variant="secondary" onPress={onClose} testID="invite-cancel">
              {tFeed("cancel")}
            </Button>
            <Button onPress={() => onSend(message)} testID="invite-send">
              {t("inviteSend")}
            </Button>
          </View>
        </View>
      </View>
    </Modal>
  );
}
