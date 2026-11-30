import { Pressable, StyleSheet, Text, useColorScheme, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "@bsn/i18n";
import { colors, glass, radius } from "@bsn/ui";
import {
  CHROME_MAX_FONT_SCALE,
  GlassView,
  elevationShadow,
  rgba,
  useReducedTransparency,
} from "@bsn/ui/native";
import { useThemeColors } from "../lib/theme";

/**
 * Header surface for the tab screens: a floating glass sheet (strong glass, bottom radius `panel`, e2 shadow,
 * specular edge) over a teal canvas wash. Solid card-rt with the same shape when transparency is reduced.
 * The bar stays in flow, so nothing sits under it.
 */
export function GlassHeaderBackground() {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const c = colors[scheme];
  const reduced = useReducedTransparency();
  const [wa, wb] = glass.washAlpha[scheme];
  return (
    <View
      testID="glass-header"
      style={[
        StyleSheet.absoluteFill,
        elevationShadow("e2", scheme),
        {
          backgroundColor: `rgb(${c.canvas})`,
          borderBottomLeftRadius: radius.panel,
          borderBottomRightRadius: radius.panel,
        },
      ]}
    >
      {reduced ? null : (
        <View
          testID="glass-header-wash"
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            {
              borderBottomLeftRadius: radius.panel,
              borderBottomRightRadius: radius.panel,
              overflow: "hidden",
            },
          ]}
        >
          <View style={[StyleSheet.absoluteFill, { backgroundColor: rgba(c["wash-a"], wa) }]} />
          <View
            style={{
              position: "absolute",
              top: -radius.panel,
              right: -radius.panel,
              width: 160,
              height: 120,
              borderRadius: radius.full,
              backgroundColor: rgba(c["wash-b"], wb),
            }}
          />
        </View>
      )}
      <GlassView
        level="strong"
        radius="panel"
        style={[StyleSheet.absoluteFill, { borderTopLeftRadius: 0, borderTopRightRadius: 0 }]}
      />
    </View>
  );
}

/** Header title that follows Dynamic Type up to 1.35x so it is never clipped by the fixed-height bar. */
export function GlassHeaderTitle({ children }: { children?: string }) {
  return (
    <Text
      accessibilityRole="header"
      numberOfLines={1}
      maxFontSizeMultiplier={CHROME_MAX_FONT_SCALE}
      className="text-h3 font-bold text-foreground"
    >
      {children}
    </Text>
  );
}

/**
 * Arrow-only back button with a token ring, so in light mode the circle stays visible on the near-white
 * header like it does in dark (R2-14). Shows only when there is a screen to go back to.
 */
function StackBackButton({ canGoBack }: { canGoBack?: boolean }) {
  const router = useRouter();
  const theme = useThemeColors();
  const { t } = useTranslation("chat");
  if (!canGoBack) return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t("back")}
      testID="header-back"
      onPress={() => router.back()}
      className="min-h-touch min-w-touch items-center justify-center rounded-full border border-border bg-card"
    >
      <Ionicons name="chevron-back" size={22} color={theme.foreground} />
    </Pressable>
  );
}

/**
 * Stack headers (native): opaque token surface (a transparent native header would put screen content
 * under it on iOS 26), arrow-only back, no route names, title capped like the tab headers.
 */
export function useStackScreenOptions() {
  const theme = useThemeColors();
  return {
    headerTransparent: false,
    headerStyle: { backgroundColor: theme.background },
    headerTintColor: theme.foreground,
    headerBackButtonDisplayMode: "minimal" as const,
    headerLeft: ({ canGoBack }: { canGoBack?: boolean }) => (
      <StackBackButton canGoBack={canGoBack} />
    ),
    headerShadowVisible: false,
    headerTitle: ({ children }: { children: string }) => (
      <GlassHeaderTitle>{children}</GlassHeaderTitle>
    ),
  };
}
