import type { ElementType, HTMLAttributes, ReactNode } from "react";

export type GlassLevel = "subtle" | "regular" | "strong";

/** Literal class names so Tailwind's content scan emits them. */
const LEVEL_CLASS: Record<GlassLevel, string> = {
  subtle: "glass-subtle",
  regular: "glass-regular",
  strong: "glass-strong",
};

export interface GlassSurfaceProps extends HTMLAttributes<HTMLElement> {
  level?: GlassLevel;
  as?: ElementType;
  children?: ReactNode;
}

/**
 * Frosted surface. The `glass-*` utilities already fall back to a solid card colour under
 * `prefers-reduced-transparency`, `data-transparency="reduced"` and when `backdrop-filter` is missing.
 * Text rules: foreground on regular and strong, muted/primary/danger only on strong.
 */
export function GlassSurface({
  level = "regular",
  as: Tag = "div",
  className = "",
  children,
  ...rest
}: GlassSurfaceProps) {
  return (
    <Tag className={`${LEVEL_CLASS[level]} ${className}`.trim()} {...rest}>
      {children}
    </Tag>
  );
}
