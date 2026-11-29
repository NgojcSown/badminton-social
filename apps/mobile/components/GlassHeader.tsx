import { StyleSheet, Text } from "react-native";
import { CHROME_MAX_FONT_SCALE, GlassView } from "@bsn/ui/native";
import { useThemeColors } from "../lib/theme";

/** Header surface for the tab screens: glass strong (solid when transparency is reduced), in flow, so nothing sits under it. */
export function GlassHeaderBackground() {
  return <GlassView level="strong" radius="none" style={StyleSheet.absoluteFill} />;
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
    headerShadowVisible: false,
    headerTitle: ({ children }: { children: string }) => (
      <GlassHeaderTitle>{children}</GlassHeaderTitle>
    ),
  };
}
