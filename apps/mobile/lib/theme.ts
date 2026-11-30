import { useColorScheme } from "react-native";
import { colors, rgb } from "@bsn/ui";

/** Design-token colours as concrete values for places NativeWind classes cannot reach (headers, tab bar). */
export function useThemeColors() {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const c = colors[scheme];
  return {
    canvas: rgb(c.canvas),
    background: rgb(c.background),
    surface: rgb(c.surface),
    foreground: rgb(c.foreground),
    muted: rgb(c.muted),
    border: rgb(c.border),
    primary: rgb(c.primary),
    primaryForeground: rgb(c["primary-foreground"]),
    danger: rgb(c.danger),
    dangerForeground: rgb(c["danger-foreground"]),
  };
}
