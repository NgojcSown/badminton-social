import { createContext, useContext, type ReactNode } from "react";
import {
  Platform,
  StyleSheet,
  useColorScheme,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { BlurView } from "expo-blur";
import { GlassView as NativeGlassView, isLiquidGlassAvailable } from "expo-glass-effect";
import { colors, elevation, glass, radius, type GlassLevel } from "../tokens";
import { blurIntensity, pickGlassMode, rgba } from "./display-prefs";

export interface DisplayPrefsValue {
  /** Effective flags: OS OR setting. */
  reduceTransparency: boolean;
  reduceMotion: boolean;
  /** The OS flags, so Settings can show a row as forced on. */
  osReduceTransparency: boolean;
  osReduceMotion: boolean;
  setReduceTransparency: (value: boolean) => void;
  setReduceMotion: (value: boolean) => void;
}

const noop = () => {};
export const DisplayPrefsContext = createContext<DisplayPrefsValue>({
  reduceTransparency: false,
  reduceMotion: false,
  osReduceTransparency: false,
  osReduceMotion: false,
  setReduceTransparency: noop,
  setReduceMotion: noop,
});

export const useDisplayPrefs = () => useContext(DisplayPrefsContext);
export const useReducedTransparency = () => useContext(DisplayPrefsContext).reduceTransparency;
export const useReducedMotion = () => useContext(DisplayPrefsContext).reduceMotion;

function nativeGlassAvailable(): boolean {
  if (Platform.OS !== "ios") return false;
  try {
    return isLiquidGlassAvailable();
  } catch {
    return false;
  }
}

export interface GlassViewProps {
  /** Text on `clear` is forbidden, on `regular` only foreground; use `strong` for chrome with labels. */
  level?: GlassLevel;
  /** Strong tint without blur: for controls over the map. */
  opaque?: boolean;
  radius?: keyof typeof radius | "none";
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
  testID?: string;
  pointerEvents?: ViewStyle["pointerEvents"];
  onLayout?: (e: import("react-native").LayoutChangeEvent) => void;
}

/**
 * One glass surface for every screen: native liquid glass (iOS 26), BlurView with the strong tint
 * (older iOS), or a solid fallback (reduced transparency, Android, Expo Go without the native view).
 * Callers never branch on platform themselves.
 */
export function GlassView({
  level = "strong",
  opaque = false,
  radius: r = "panel",
  style,
  children,
  testID,
  pointerEvents,
  onLayout,
}: GlassViewProps) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const c = colors[scheme];
  const reduced = useReducedTransparency();
  const mode = pickGlassMode({
    platform: Platform.OS,
    reducedTransparency: reduced,
    nativeGlassAvailable: nativeGlassAvailable(),
    level,
    opaque,
  });
  const alpha = glass.level[level].alpha;
  const fb = glass.fallbackEdge[scheme];
  const base: ViewStyle = {
    borderRadius: r === "none" ? 0 : radius[r],
    borderWidth: r === "none" ? 0 : StyleSheet.hairlineWidth,
    overflow: "hidden",
  };
  const shadow: ViewStyle =
    Platform.OS === "android" && r !== "none" ? { elevation: elevation.e2.android } : {};

  if (mode === "solid") {
    return (
      <View
        testID={testID}
        pointerEvents={pointerEvents}
        onLayout={onLayout}
        style={[
          base,
          shadow,
          { backgroundColor: `rgb(${c["card-rt"]})`, borderColor: rgba(fb.rgb, fb.alpha) },
          style,
        ]}
      >
        {children}
      </View>
    );
  }
  const edge = rgba(c["glass-edge"], glass.edgeAlpha[scheme]);
  if (mode === "opaque") {
    return (
      <View
        testID={testID}
        pointerEvents={pointerEvents}
        onLayout={onLayout}
        style={[
          base,
          { backgroundColor: rgba(c["glass-tint"], glass.level.strong.alpha), borderColor: edge },
          style,
        ]}
      >
        {children}
      </View>
    );
  }
  if (mode === "native") {
    return (
      <NativeGlassView
        testID={testID}
        pointerEvents={pointerEvents}
        onLayout={onLayout}
        glassEffectStyle={level === "regular" ? "regular" : "clear"}
        tintColor={rgba(c["glass-tint"], alpha)}
        colorScheme={scheme}
        style={[base, style]}
      >
        {children}
      </NativeGlassView>
    );
  }
  return (
    <View
      testID={testID}
      pointerEvents={pointerEvents}
      onLayout={onLayout}
      style={[base, { borderColor: edge }, style]}
    >
      <BlurView
        intensity={blurIntensity(level)}
        tint={scheme === "dark" ? "systemThinMaterialDark" : "systemThinMaterialLight"}
        style={StyleSheet.absoluteFill}
      />
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { backgroundColor: rgba(c["glass-tint"], alpha) }]}
      />
      {children}
    </View>
  );
}
