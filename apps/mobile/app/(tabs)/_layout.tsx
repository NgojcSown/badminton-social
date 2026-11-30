import { Link, Tabs } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "@bsn/i18n";
import { Avatar, CHROME_MAX_FONT_SCALE } from "@bsn/ui/native";
import { GlassHeaderBackground, GlassHeaderTitle } from "../../components/GlassHeader";
import { GlassTabBar } from "../../components/GlassTabBar";
import { DEFAULT_TAB_BAR_INSET, TabBarInsetContext } from "../../lib/tab-bar-inset";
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
            className="absolute -right-3 -top-3 min-h-[18px] min-w-[18px] items-center justify-center rounded-full bg-danger px-1"
          >
            <Text
              maxFontSizeMultiplier={CHROME_MAX_FONT_SCALE}
              className="text-center text-caption font-bold text-danger-foreground"
            >
              {text}
            </Text>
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
        <View className="rounded-full bg-primary p-0.5">
          <Avatar name={name} size="sm" />
        </View>
      </Pressable>
    </Link>
  );
}

function HeaderRight() {
  return (
    <View className="flex-row items-center gap-1 pr-1">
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
  const [inset, setInset] = useState(DEFAULT_TAB_BAR_INSET);
  return (
    <TabBarInsetContext.Provider value={inset}>
      <View style={{ flex: 1, backgroundColor: theme.canvas }}>
        <Tabs
          tabBar={(props) => <GlassTabBar {...props} onHeight={setInset} />}
          screenOptions={{
            headerRight: () => <HeaderRight />,
            headerBackground: () => <GlassHeaderBackground />,
            headerTitle: ({ children }) => <GlassHeaderTitle>{children}</GlassHeaderTitle>,
            headerStyle: { backgroundColor: "transparent" },
            headerTintColor: theme.foreground,
            headerShadowVisible: false,
            // Canvas behind the header sheet, so its rounded corners never show the navigator's default light layer (R2-1).
            sceneStyle: { backgroundColor: theme.canvas },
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
                tabBarBadge:
                  tab.name === "messages" && messages > 0 ? badgeText(messages) : undefined,
              }}
            />
          ))}
        </Tabs>
      </View>
    </TabBarInsetContext.Provider>
  );
}

export default function TabsLayout() {
  return (
    <UnreadProvider>
      <TabsInner />
    </UnreadProvider>
  );
}
