import { Link, Tabs } from "expo-router";
import { Pressable, Text } from "react-native";
import { useTranslation } from "@bsn/i18n";

function ProfileButton() {
  const { t } = useTranslation("nav");
  return (
    <Link href="/profile" asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={t("profile")}
        testID="header-profile"
        className="min-h-touch min-w-touch items-center justify-center px-3"
      >
        <Text className="text-body font-semibold text-primary">{t("profile")}</Text>
      </Pressable>
    </Link>
  );
}

/** Order here is the tab order. Profile is not a tab: it opens from the header. */
const TABS = [
  { name: "feed", label: "feed" },
  { name: "find", label: "findPartners" },
  { name: "clubs", label: "clubs" },
  { name: "rankings", label: "rankings" },
  { name: "tournaments", label: "tournaments" },
  { name: "courts", label: "courts" },
  { name: "messages", label: "messages" },
] as const;

export default function TabsLayout() {
  const { t } = useTranslation("nav");
  return (
    <Tabs screenOptions={{ headerRight: () => <ProfileButton />, tabBarIcon: () => null }}>
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{ title: t(tab.label), tabBarButtonTestID: `tab-${tab.name}` }}
        />
      ))}
    </Tabs>
  );
}
