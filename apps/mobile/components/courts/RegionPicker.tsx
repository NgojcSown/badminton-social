import { useState } from "react";
import { FlatList, Modal, Pressable, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "@bsn/i18n";
import { useThemeColors } from "../../lib/theme";

export interface RegionOption {
  value: string;
  label: string;
}

/** Button showing the current choice; opens a searchable sheet so long province/district lists never clip. */
export function RegionPicker({
  title,
  allLabel,
  options,
  value,
  onChange,
  testID,
}: {
  title: string;
  allLabel: string;
  options: RegionOption[];
  value: string;
  onChange: (value: string) => void;
  testID?: string;
}) {
  const { t } = useTranslation("courts");
  const theme = useThemeColors();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const current = options.find((o) => o.value === value)?.label ?? allLabel;
  const needle = q.trim().toLowerCase();
  const shown = [
    { value: "", label: allLabel },
    ...options.filter((o) => !needle || o.label.toLowerCase().includes(needle)),
  ];
  const close = () => {
    setOpen(false);
    setQ("");
  };
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={`${title}: ${current}`}
        className="min-h-touch flex-1 flex-row items-center justify-between rounded-md border border-border px-3"
      >
        <Text numberOfLines={1} className="flex-1 text-body text-foreground">
          {current}
        </Text>
        <Ionicons
          name="chevron-down"
          size={16}
          color={theme.muted}
          style={{ marginLeft: 12 }}
          accessibilityElementsHidden
          importantForAccessibility="no"
        />
      </Pressable>
      <Modal visible={open} animationType="slide" onRequestClose={close}>
        <View className="flex-1 gap-2 bg-background p-4 pt-12">
          <View className="flex-row items-center justify-between">
            <Text accessibilityRole="header" className="text-heading font-bold text-foreground">
              {title}
            </Text>
            <Pressable
              onPress={close}
              accessibilityRole="button"
              className="min-h-touch justify-center"
            >
              <Text className="text-body font-semibold text-primary">{t("close")}</Text>
            </Pressable>
          </View>
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder={t("regionSearch")}
            accessibilityLabel={t("regionSearch")}
            autoCorrect={false}
            className="min-h-touch rounded-md border border-border px-3 text-body text-foreground"
          />
          <FlatList
            data={shown}
            keyExtractor={(o) => o.value || "all"}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={<Text className="text-body text-muted">{t("regionNone")}</Text>}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => {
                  onChange(item.value);
                  close();
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: item.value === value }}
                className="min-h-touch justify-center border-b border-border"
              >
                <Text
                  className={`text-body ${item.value === value ? "font-bold text-primary" : "text-foreground"}`}
                >
                  {item.label}
                </Text>
              </Pressable>
            )}
          />
        </View>
      </Modal>
    </>
  );
}
