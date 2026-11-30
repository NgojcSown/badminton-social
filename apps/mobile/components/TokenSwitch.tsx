import { Switch, useColorScheme, type SwitchProps } from "react-native";
import { colors } from "@bsn/ui";
import { switchColors } from "../lib/switch-colors";

/** Switch on design tokens (off track, thumb, iOS background), so dark mode has no default white pill. */
export function TokenSwitch(
  props: Omit<SwitchProps, "trackColor" | "thumbColor" | "ios_backgroundColor">,
) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  return <Switch {...props} {...switchColors(colors[scheme])} />;
}
