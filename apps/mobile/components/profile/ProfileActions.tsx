import { useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Button } from "@bsn/ui/native";
import { useTranslation } from "@bsn/i18n";

/** Actions under the name, with a ⋯ menu for the less common ones (sign out, delete account). */
export function ProfileActions({
  userId,
  busy,
  onSignOut,
  onDelete,
}: {
  userId?: string;
  busy: boolean;
  onSignOut: () => void;
  onDelete: () => void;
}) {
  const { t } = useTranslation("auth");
  const { t: tSafety } = useTranslation("safety");
  const { t: tPlayer } = useTranslation("player");
  const { t: tBooking } = useTranslation("booking");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  return (
    <View className="gap-2">
      <View className="flex-row flex-wrap items-center gap-2">
        <Button
          variant="secondary"
          onPress={() => userId && router.push(`/player/${userId}`)}
          testID="open-public-profile"
        >
          {tPlayer("title")}
        </Button>
        <Button
          variant="secondary"
          onPress={() => router.push("/notifications")}
          testID="open-notifications"
        >
          {tSafety("notifications")}
        </Button>
        <Button variant="secondary" onPress={() => router.push("/bookings")} testID="open-bookings">
          {tBooking("myBookings")}
        </Button>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("moreActions")}
          testID="profile-more"
          onPress={() => setOpen(true)}
          className="min-h-touch min-w-touch items-center justify-center rounded-full border border-control bg-card"
        >
          <Text className="text-h3 font-bold text-foreground">⋯</Text>
        </Pressable>
      </View>
      <Modal transparent animationType="fade" visible={open} onRequestClose={() => setOpen(false)}>
        <Pressable
          className="flex-1 justify-end bg-canvas/60 p-4"
          onPress={() => setOpen(false)}
          accessibilityLabel={tSafety("cancel")}
        >
          <View className="gap-2 rounded-card border border-border bg-card p-3">
            <Button
              variant="secondary"
              loading={busy}
              loadingLabel={t("signOut")}
              onPress={() => {
                setOpen(false);
                onSignOut();
              }}
              testID="sign-out"
            >
              {t("signOut")}
            </Button>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setOpen(false);
                onDelete();
              }}
              testID="delete-account"
              className="min-h-touch min-w-touch items-center justify-center rounded-md border border-danger px-4"
            >
              <Text className="text-body font-semibold text-danger">
                {tSafety("deleteAccount")}
              </Text>
            </Pressable>
            <Button variant="ghost" onPress={() => setOpen(false)} testID="profile-more-close">
              {tSafety("cancel")}
            </Button>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}
