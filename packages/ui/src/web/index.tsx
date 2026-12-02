"use client";

import type { ReactNode } from "react";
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

export type * from "../types";

const buttonStyles = {
  primary: "bg-primary text-primary-foreground",
  secondary: "bg-secondary text-secondary-foreground",
  ghost: "bg-transparent text-primary",
} as const;

export function Button({
  variant = "primary",
  loading = false,
  disabled = false,
  onPress,
  accessibilityLabel,
  loadingLabel,
  testID,
  submit = false,
  children,
}: ButtonProps) {
  const inactive = disabled || loading;
  return (
    <button
      type={submit ? "submit" : "button"}
      onClick={onPress}
      disabled={inactive}
      aria-busy={loading || undefined}
      aria-label={accessibilityLabel}
      data-testid={testID}
      className={`inline-flex min-h-touch min-w-touch items-center justify-center gap-2 rounded-md px-4 text-body font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${buttonStyles[variant]} ${inactive ? "opacity-50 cursor-not-allowed" : ""}`}
    >
      {loading ? (
        <span
          role="status"
          aria-label={loadingLabel}
          className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      ) : null}
      {children}
    </button>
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
  required,
  testID,
}: TextInputProps) {
  const id = testID ?? `input-${label.replace(/\W+/g, "-").toLowerCase()}`;
  const errorId = `${id}-error`;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-body font-medium text-foreground">
        {label}
        {required ? (
          <span aria-hidden="true" className="ml-1 text-danger">
            *
          </span>
        ) : null}
      </label>
      <input
        id={id}
        aria-required={required || undefined}
        data-testid={testID}
        type={secureTextEntry ? "password" : inputType}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChangeText?.(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`min-h-touch rounded-md border bg-background px-3 text-body text-foreground placeholder:text-muted disabled:opacity-50 ${error ? "border-danger" : "border-control"}`}
      />
      {error ? (
        <p id={errorId} role="alert" className="text-[14px] leading-5 text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

const textStyles = {
  body: "text-body text-foreground",
  lead: "text-lead text-foreground",
  muted: "text-body text-muted",
  caption: "text-caption text-muted",
} as const;

export function Text({ variant = "body", children }: TextProps) {
  return <p className={textStyles[variant]}>{children}</p>;
}

const headingStyles = { 1: "text-h1", 2: "text-h2", 3: "text-h3" } as const;

export function Heading({ level = 1, children }: HeadingProps) {
  const Tag = `h${level}` as const;
  return <Tag className={`${headingStyles[level]} font-bold text-foreground`}>{children}</Tag>;
}

export function Screen({ children }: ScreenProps): ReactNode {
  return <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-6">{children}</div>;
}

const avatarSizes = {
  sm: "h-8 w-8 text-caption",
  md: "h-11 w-11 text-body",
  lg: "h-16 w-16 text-h3",
};

export function Avatar({ name, size = "md" }: AvatarProps) {
  return (
    <span
      role="img"
      aria-label={name}
      // The 1 px control ring keeps the circle visible where bg-secondary meets a pale panel (audit E W18).
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-secondary font-semibold text-secondary-foreground ring-1 ring-inset ring-control ${avatarSizes[size]}`}
    >
      {initials(name)}
    </span>
  );
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border p-8 text-center">
      <h2 className="text-h3 font-bold text-foreground">{title}</h2>
      {description ? <p className="text-body text-muted">{description}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}
