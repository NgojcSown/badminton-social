import type { ReactNode } from "react";

const focus =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

/** Toggle chip (filter). Solid, so text never depends on what scrolls behind it. */
export function Chip({
  selected = false,
  onPress,
  children,
  testID,
}: {
  selected?: boolean;
  onPress?: () => void;
  children: ReactNode;
  testID?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onPress}
      data-testid={testID}
      className={`inline-flex min-h-touch items-center gap-1 rounded-full border px-4 text-label font-semibold transition-colors duration-m-fast ${focus} ${selected ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground"}`}
    >
      {children}
    </button>
  );
}

export type StatusTone = "success" | "warning" | "info" | "danger";

const TONE: Record<StatusTone, { cls: string; icon: string }> = {
  success: { cls: "text-success", icon: "✓" },
  warning: { cls: "text-warning", icon: "!" },
  info: { cls: "text-info", icon: "i" },
  danger: { cls: "text-danger", icon: "✕" },
};

/** Status chip: solid card, icon plus text (never colour alone). `md` is 14 px, for a page's main status. */
export function StatusChip({
  tone,
  size = "sm",
  testID,
  children,
}: {
  tone: StatusTone;
  size?: "sm" | "md";
  testID?: string;
  children: ReactNode;
}) {
  const t = TONE[tone];
  return (
    <span
      data-testid={testID}
      className={`inline-flex items-center gap-1 rounded-full border border-current bg-card font-semibold ${size === "md" ? "min-h-8 px-3 text-label" : "px-3 text-caption"} ${t.cls}`}
    >
      <span aria-hidden="true" className="font-bold">
        {t.icon}
      </span>
      <span className="text-foreground">{children}</span>
    </span>
  );
}
