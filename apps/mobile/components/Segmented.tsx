import { Pressable, Text, View } from "react-native";
import { CHIP_MAX_FONT_SCALE } from "@bsn/ui/native";

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  testID?: string;
}

/** Compact two-or-three way switch (List / Map). One line per segment, text capped like a chip. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  testID,
}: {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  testID?: string;
}) {
  return (
    <View
      testID={testID}
      accessibilityRole="tablist"
      className="flex-row rounded-full border border-control bg-card p-0.5"
    >
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            testID={o.testID}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={o.label}
            className={`min-h-touch justify-center rounded-full px-4 ${selected ? "bg-primary" : ""}`}
          >
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={CHIP_MAX_FONT_SCALE}
              className={`text-body font-semibold ${selected ? "text-primary-foreground" : "text-foreground"}`}
            >
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
