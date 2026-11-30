import type { ComponentProps } from "react";
import { Pressable, Text, useWindowDimensions, View } from "react-native";
import { isLargeText } from "../lib/large-text";
import type { Tabs } from "expo-router";
import { CHROME_MAX_FONT_SCALE, GlassView, TAB_LABEL_MAX_FONT_SCALE } from "@bsn/ui/native";
import { spacing } from "@bsn/ui";
import { useThemeColors } from "../lib/theme";

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>["tabBar"]>>[0];

export const TAB_BAR_GAP = spacing[3];

/**
 * Floating glass capsule over the content. The active tab is a solid teal capsule with the on-primary
 * text colour, so selection is not a colour-only or blur-only cue. Labels scale with Dynamic Type up
 * to 1.15x (the badge to 1.35x) and all share one size (R3-6), so none shrinks or sits lower than the others. The full name is the accessibilityLabel.
 */
export function GlassTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
  onHeight,
}: TabBarProps & { onHeight: (h: number) => void }) {
  const theme = useThemeColors();
  // R3-6: every label gets the same size; at accessibility sizes it stops scaling so the longest one fits.
  const labelScale = isLargeText(useWindowDimensions().fontScale) ? 1 : TAB_LABEL_MAX_FONT_SCALE;
  const bottom = Math.max(insets.bottom, spacing[2]);
  return (
    <View
      pointerEvents="box-none"
      style={{ position: "absolute", left: TAB_BAR_GAP, right: TAB_BAR_GAP, bottom }}
      onLayout={(e) => onHeight(e.nativeEvent.layout.height + bottom + spacing[2])}
    >
      <GlassView level="strong" radius="panel" testID="glass-tab-bar">
        <View accessibilityRole="tablist" className="flex-row items-stretch gap-1 px-3 py-1">
          {state.routes.map((route, index) => {
            const { options } = descriptors[route.key]!;
            const focused = state.index === index;
            const label =
              typeof options.tabBarLabel === "string" ? options.tabBarLabel : route.name;
            const color = focused ? theme.primaryForeground : theme.muted;
            const badge = options.tabBarBadge;
            return (
              <Pressable
                key={route.key}
                testID={options.tabBarButtonTestID}
                accessibilityRole="tab"
                accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
                accessibilityState={{ selected: focused }}
                onPress={() => {
                  const event = emitter.emit({
                    type: "tabPress",
                    target: route.key,
                    canPreventDefault: true,
                  });
                  if (!focused && !event.defaultPrevented) navigateToTab(route.key);
                }}
                style={{ flex: 1, backgroundColor: focused ? theme.primary : "transparent" }}
                className="min-h-touch items-center justify-start gap-0.5 rounded-lg px-1 py-1.5"
              >
                <View>
                  {options.tabBarIcon?.({ focused, color, size: 24 })}
                  {badge != null && badge !== "" ? (
                    <View
                      testID="tab-badge"
                      className="absolute -right-2 -top-1 min-w-[18px] items-center rounded-full bg-danger px-1"
                    >
                      <Text
                        maxFontSizeMultiplier={CHROME_MAX_FONT_SCALE}
                        className="text-caption font-bold text-danger-foreground"
                      >
                        {badge}
                      </Text>
                    </View>
                  ) : null}
                </View>
                <Text
                  maxFontSizeMultiplier={labelScale}
                  numberOfLines={1}
                  // R4-2: only the longest label (vi "Câu lạc bộ") shrinks, and only when it does not fit.
                  adjustsFontSizeToFit={route.name === "clubs"}
                  minimumFontScale={route.name === "clubs" ? 0.75 : undefined}
                  style={{ color }}
                  className="text-center text-caption font-semibold"
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </GlassView>
    </View>
  );
}
