import { Link, Tabs } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "@bsn/i18n";
import { Avatar } from "@bsn/ui/native";
import { useSession } from "../../lib/auth";
import { badgeText, labelWithCount } from "../../lib/nav-badge";
import { useThemeColors } from "../../lib/theme";
import { UnreadProvider, useUnread } from "../../lib/unread";

type IconName = keyof typeof Ionicons.glyphMap;

function BellButton() {
  const { t } = useTranslation("safety");
  const { notifications } = useUnread();
  const theme = useThemeColors();
  const text = badgeText(notifications);
  return (
    <Link href="/notifications" asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={labelWithCount(t("notifications"), notifications, t("unread"))}
        testID="header-bell"
        className="min-h-touch min-w-touch items-center justify-center"
      >
        <Ionicons name="notifications-outline" size={24} color={theme.foreground} />
        {text ? (
          <View
            testID="header-bell-count"
            className="absolute right-1 top-1 min-w-[18px] items-center rounded-full bg-danger px-1"
          >
            <Text className="text-caption font-bold text-danger-foreground">{text}</Text>
          </View>
        ) : null}
      </Pressable>
    </Link>
  );
}

function MoreButton() {
  const { t } = useTranslation("nav");
  const session = useSession();
  const name =
    (session?.user.user_metadata?.display_name as string | undefined) ?? session?.user.email ?? "";
  return (
    <Link href="/more" asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={t("moreMenu")}
        testID="header-more"
        className="min-h-touch min-w-touch items-center justify-center"
      >
        <Avatar name={name} size="sm" />
      </Pressable>
    </Link>
  );
}

function HeaderRight() {
  return (
    <View className="flex-row items-center pr-1">
      <BellButton />
      <MoreButton />
    </View>
  );
}

/**
 * Order here is the tab order. Tournaments, Rankings, bookings and Profile are not tabs:
 * they open from the header avatar ("More"), keeping the bar to five labelled icons.
 */
const TABS: readonly {
  name: string;
  label: "feed" | "findShort" | "clubs" | "courts" | "messages";
  title: "feed" | "findPartners" | "clubs" | "courts" | "messages";
  icon: IconName;
  iconActive: IconName;
}[] = [
  {
    name: "feed",
    label: "feed",
    title: "feed",
    icon: "newspaper-outline",
    iconActive: "newspaper",
  },
  {
    name: "find",
    label: "findShort",
    title: "findPartners",
    icon: "people-outline",
    iconActive: "people",
  },
  { name: "clubs", label: "clubs", title: "clubs", icon: "shield-outline", iconActive: "shield" },
  {
    name: "courts",
    label: "courts",
    title: "courts",
    icon: "location-outline",
    iconActive: "location",
  },
  {
    name: "messages",
    label: "messages",
    title: "messages",
    icon: "chatbubble-outline",
    iconActive: "chatbubble",
  },
];

function TabsInner() {
  const { t } = useTranslation("nav");
  const { messages } = useUnread();
  const theme = useThemeColors();
  return (
    <Tabs
      screenOptions={{
        headerRight: () => <HeaderRight />,
        headerStyle: { backgroundColor: theme.background },
        headerTintColor: theme.foreground,
        headerShadowVisible: true,
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.muted,
        tabBarStyle: { backgroundColor: theme.background, borderTopColor: theme.border },
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
        tabBarAllowFontScaling: false,
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: t(tab.title),
            tabBarLabel: t(tab.label),
            tabBarButtonTestID: `tab-${tab.name}`,
            tabBarIcon: ({ color, size, focused }) => (
              <Ionicons
                name={focused ? tab.iconActive : tab.icon}
                size={size}
                color={String(color)}
              />
            ),
            tabBarBadge: tab.name === "messages" && messages > 0 ? badgeText(messages) : undefined,
            tabBarBadgeStyle: { backgroundColor: theme.danger, color: theme.dangerForeground },
          }}
        />
      ))}
    </Tabs>
  );
}

export default function TabsLayout() {
  return (
    <UnreadProvider>
      <TabsInner />
    </UnreadProvider>
  );
}
