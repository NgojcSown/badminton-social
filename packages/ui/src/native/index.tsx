import {
  ActivityIndicator,
  Pressable,
  Text as RNText,
  TextInput as RNTextInput,
  useColorScheme,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  initials,
  type AvatarProps,
  type ButtonProps,
  type EmptyStateProps,
  type HeadingProps,
  type ScreenProps,
  type TextInputProps,
  type TextProps,
} from "../types";
import { colors, rgb } from "../tokens";
import { CHROME_MAX_FONT_SCALE } from "./display-prefs";

export type * from "../types";
export * from "./glass";
export * from "./display-prefs";

const buttonStyles = {
  primary: { box: "bg-primary", text: "text-primary-foreground" },
  secondary: { box: "bg-secondary", text: "text-secondary-foreground" },
  ghost: { box: "bg-transparent", text: "text-primary" },
} as const;

export function Button({
  variant = "primary",
  loading = false,
  disabled = false,
  onPress,
  accessibilityLabel,
  loadingLabel,
  testID,
  children,
}: ButtonProps) {
  const inactive = disabled || loading;
  const s = buttonStyles[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: inactive, busy: loading }}
      className={`min-h-touch min-w-touch flex-row items-center justify-center gap-2 rounded-md px-4 ${s.box} ${inactive ? "opacity-50" : ""}`}
    >
      {loading ? <ActivityIndicator accessibilityLabel={loadingLabel} /> : null}
      {typeof children === "string" ? (
        <RNText className={`text-body font-semibold ${s.text}`}>{children}</RNText>
      ) : (
        children
      )}
    </Pressable>
  );
}

export function TextInput({
  label,
  value,
  onChangeText,
  placeholder,
  error,
  disabled,
  secureTextEntry,
  inputType = "text",
  autoComplete,
  testID,
}: TextInputProps) {
  const scheme = useColorScheme();
  return (
    <View className="gap-1">
      <RNText className="text-body font-medium text-foreground">{label}</RNText>
      <RNTextInput
        testID={testID}
        accessibilityLabel={label}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={rgb(colors[scheme === "dark" ? "dark" : "light"].muted)}
        editable={!disabled}
        secureTextEntry={secureTextEntry}
        keyboardType={inputType === "email" ? "email-address" : "default"}
        autoCapitalize={inputType === "email" || secureTextEntry ? "none" : "sentences"}
        autoCorrect={false}
        autoComplete={autoComplete as never}
        className={`min-h-touch rounded-md border bg-background px-3 text-body text-foreground ${error ? "border-danger" : "border-control"} ${disabled ? "opacity-50" : ""}`}
      />
      {error ? (
        <RNText accessibilityRole="alert" className="text-caption text-danger">
          {error}
        </RNText>
      ) : null}
    </View>
  );
}

const textStyles = {
  body: "text-body text-foreground",
  lead: "text-lead text-foreground",
  muted: "text-body text-muted",
  caption: "text-caption text-muted",
} as const;

export function Text({ variant = "body", children }: TextProps) {
  return <RNText className={textStyles[variant]}>{children}</RNText>;
}

const headingStyles = { 1: "text-h1", 2: "text-h2", 3: "text-h3" } as const;

export function Heading({ level = 1, children }: HeadingProps) {
  return (
    <RNText
      accessibilityRole="header"
      className={`${headingStyles[level]} font-bold text-foreground`}
    >
      {children}
    </RNText>
  );
}

/** Edges: the tab/stack header already handles the top inset, so only horizontal + bottom here. */
export function Screen({ children }: ScreenProps) {
  return (
    <SafeAreaView edges={["left", "right"]} className="flex-1 bg-background">
      <View className="flex-1 gap-4 p-4">{children}</View>
    </SafeAreaView>
  );
}

const avatarSizes = {
  sm: { box: "h-8 w-8", text: "text-caption" },
  md: { box: "h-11 w-11", text: "text-body" },
  lg: { box: "h-16 w-16", text: "text-h3" },
} as const;

/** Initials avatar. The 1 px control ring keeps the circle visible where bg-secondary meets a slate header (dark). */
export function Avatar({ name, size = "md" }: AvatarProps) {
  const s = avatarSizes[size];
  return (
    <View
      accessibilityRole="image"
      accessibilityLabel={name}
      className={`items-center justify-center rounded-full border border-control bg-secondary ${s.box}`}
    >
      <RNText
        maxFontSizeMultiplier={CHROME_MAX_FONT_SCALE}
        className={`font-semibold text-secondary-foreground ${s.text}`}
      >
        {initials(name)}
      </RNText>
    </View>
  );
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <View className="items-center gap-2 rounded-lg border border-dashed border-border p-8">
      <RNText accessibilityRole="header" className="text-center text-h3 font-bold text-foreground">
        {title}
      </RNText>
      {description ? (
        <RNText className="text-center text-body text-muted">{description}</RNText>
      ) : null}
      {action ? <View className="mt-2">{action}</View> : null}
    </View>
  );
}

export type StatusTone = "success" | "warning" | "info" | "danger";

const TONE: Record<StatusTone, { cls: string; icon: string }> = {
  success: { cls: "border-success", icon: "✓" },
  warning: { cls: "border-warning", icon: "!" },
  info: { cls: "border-info", icon: "i" },
  danger: { cls: "border-danger", icon: "✕" },
};

const TONE_ICON: Record<StatusTone, string> = {
  success: "text-success",
  warning: "text-warning",
  info: "text-info",
  danger: "text-danger",
};

/** Status chip: solid card, icon plus text (never colour alone). Mirrors the web StatusChip. */
export function StatusChip({ tone, label }: { tone: StatusTone; label: string }) {
  const t = TONE[tone];
  return (
    <View
      className={`flex-row items-center gap-2 self-start rounded-full border bg-card px-3 py-0.5 ${t.cls}`}
    >
      <RNText accessibilityElementsHidden className={`text-caption font-bold ${TONE_ICON[tone]}`}>
        {t.icon}
      </RNText>
      <RNText className="text-caption font-semibold text-foreground">{label}</RNText>
    </View>
  );
}
