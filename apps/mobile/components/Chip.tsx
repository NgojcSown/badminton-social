import type { ReactNode } from "react";
import { Pressable, ScrollView, Text } from "react-native";
import { CHIP_MAX_FONT_SCALE } from "@bsn/ui/native";

/**
 * Filter/tab pill. One line, text capped at 1.15x, so at the largest Dynamic Type a label never
 * wraps inside the pill (the full radius would cut it); long rows scroll instead (see ChipRow).
 */
export function Chip({
  label,
  selected,
  onPress,
  testID,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  testID?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      className={`min-h-touch justify-center rounded-full border px-4 ${selected ? "border-primary bg-primary" : "border-control bg-card"}`}
    >
      <Text
        numberOfLines={1}
        maxFontSizeMultiplier={CHIP_MAX_FONT_SCALE}
        className={`text-body font-semibold ${selected ? "text-primary-foreground" : "text-foreground"}`}
      >
        {label}
      </Text>
    </Pressable>
  );
}

/** One horizontally scrolling row per chip group, so a group never takes several lines. */
export function ChipRow({ children, testID }: { children: ReactNode; testID?: string }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      testID={testID}
      contentContainerClassName="gap-2"
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );
}
