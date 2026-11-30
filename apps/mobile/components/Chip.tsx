import { useState, type ReactNode } from "react";
import { Pressable, ScrollView, Text, useColorScheme, View } from "react-native";
import { colors } from "@bsn/ui";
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

// A 6 pt edge: wide enough to read as "more to the right", narrow enough to stay clear of the clipped chip's label (R2-4).
const FADE_STEPS = [0.4, 0.7, 1];
const FADE_STEP_WIDTH = 2;

/** Trailing edge fade in the canvas colour (opacity steps; no gradient dependency) hinting that the row scrolls. */
function TrailingFade() {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  return (
    <View
      pointerEvents="none"
      className="absolute bottom-0 right-0 top-0 flex-row"
      testID="chip-row-fade"
    >
      {FADE_STEPS.map((opacity) => (
        <View
          key={opacity}
          style={{
            width: FADE_STEP_WIDTH,
            opacity,
            backgroundColor: `rgb(${colors[scheme].canvas})`,
          }}
        />
      ))}
    </View>
  );
}

/** One horizontally scrolling row per chip group, so a group never takes several lines. */
export function ChipRow({
  children,
  testID,
  fade = false,
  snapToOffsets,
}: {
  children: ReactNode;
  testID?: string;
  fade?: boolean;
  /** Start offsets of the items: the row settles with an item flush left, so no chip is cut on the left (R2-7). */
  snapToOffsets?: number[];
}) {
  const [layoutWidth, setLayoutWidth] = useState(0);
  const [contentWidth, setContentWidth] = useState(0);
  const [offset, setOffset] = useState(0);
  // R2-4: the fade is a "more to the right" cue, so it shows only while the row can still scroll.
  const more = contentWidth - layoutWidth - offset > 1;
  return (
    <View>
      <ScrollView
        onLayout={(e) => setLayoutWidth(e.nativeEvent.layout.width)}
        onContentSizeChange={(w) => setContentWidth(w)}
        onScroll={(e) => setOffset(e.nativeEvent.contentOffset.x)}
        scrollEventThrottle={32}
        snapToOffsets={snapToOffsets}
        decelerationRate={snapToOffsets ? "fast" : undefined}
        horizontal
        showsHorizontalScrollIndicator={false}
        testID={testID}
        contentContainerClassName="gap-2 pr-8"
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
      {fade && more ? <TrailingFade /> : null}
    </View>
  );
}
