import { Pressable, ScrollView, Text, View } from "react-native";
import { Link, type Href } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "@bsn/i18n";
import { useThemeColors } from "../lib/theme";

type IconName = keyof typeof Ionicons.glyphMap;

/** The screens that used to be tabs, plus profile: each one tap from here, two from any tab. */
export default function MoreScreen() {
  const { t } = useTranslation("nav");
  const { t: tBooking } = useTranslation("booking");
  const theme = useThemeColors();
  const items: readonly { href: Href; label: string; icon: IconName; testID: string }[] = [
    { href: "/profile", label: t("profile"), icon: "person-outline", testID: "more-profile" },
    { href: "/rankings", label: t("rankings"), icon: "trophy-outline", testID: "more-rankings" },
    {
      href: "/tournaments",
      label: t("tournaments"),
      icon: "ribbon-outline",
      testID: "more-tournaments",
    },
    {
      href: "/bookings",
      label: tBooking("myBookings"),
      icon: "calendar-outline",
      testID: "more-bookings",
    },
  ];
  return (
    <ScrollView className="flex-1 bg-canvas" contentContainerClassName="p-4">
      <View className="overflow-hidden rounded-card border border-border bg-card">
        {items.map((item, i) => (
          <Link key={item.testID} href={item.href} asChild>
            <Pressable
              accessibilityRole="link"
              testID={item.testID}
              className={`min-h-touch flex-row items-center gap-3 px-4 py-3 ${i > 0 ? "border-t border-border" : ""}`}
            >
              <Ionicons name={item.icon} size={22} color={theme.primary} />
              <Text className="flex-1 text-body text-foreground">{item.label}</Text>
              <Ionicons name="chevron-forward" size={20} color={theme.muted} />
            </Pressable>
          </Link>
        ))}
      </View>
    </ScrollView>
  );
}
