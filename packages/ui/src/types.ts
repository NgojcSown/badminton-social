import type { ReactNode } from "react";

/** Prop contracts shared by web and native implementations (same names on both). */
export type ButtonVariant = "primary" | "secondary" | "ghost";

export interface ButtonProps {
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  /** Accessible name when children is not plain text. */
  accessibilityLabel?: string;
  /** Announced while loading. */
  loadingLabel?: string;
  testID?: string;
  /** Web: renders `type="submit"` so the button submits its form. No-op on native. */
  submit?: boolean;
  children: ReactNode;
}

export interface TextInputProps {
  label: string;
  value?: string;
  onChangeText?: (text: string) => void;
  placeholder?: string;
  error?: string;
  disabled?: boolean;
  secureTextEntry?: boolean;
  /** Keyboard / input type for non-secret fields. */
  inputType?: "text" | "email";
  /** Maps to `autocomplete` (web) and `autoComplete` (native), e.g. "email", "new-password". */
  autoComplete?: string;
  /** Marks the field required: a visual "*" (hidden from screen readers) plus aria-required (web). */
  required?: boolean;
  testID?: string;
}

export type TextVariant = "body" | "lead" | "muted" | "caption";
export interface TextProps {
  variant?: TextVariant;
  children: ReactNode;
}
export interface HeadingProps {
  level?: 1 | 2 | 3;
  children: ReactNode;
}
export interface ScreenProps {
  children: ReactNode;
}
export type AvatarSize = "sm" | "md" | "lg";
export interface AvatarProps {
  /** Used for initials and the accessible name. */
  name?: string;
  size?: AvatarSize;
}
export interface EmptyStateProps {
  title: string;
  description?: string;
  action?: ReactNode;
}

export const initials = (name?: string): string =>
  (name ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(-2)
    .map((p) => p[0]!.toUpperCase())
    .join("") || "?";
