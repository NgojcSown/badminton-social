import { Ionicons } from "@expo/vector-icons";
import { useThemeColors } from "../lib/theme";

/** The "more actions" ellipsis: a 22 pt icon, not the ~8 pt "⋯" glyph that looked lost in its 44 pt circle (R2-17). */
export function MoreIcon() {
  const theme = useThemeColors();
  return (
    <Ionicons
      name="ellipsis-horizontal"
      size={22}
      color={theme.foreground}
      accessibilityElementsHidden
      importantForAccessibility="no"
    />
  );
}
