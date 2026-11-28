/**
 * Single source of truth for design tokens. Everything else (Tailwind preset for web,
 * NativeWind preset for mobile, /dev/ui swatches, contrast tests) derives from this file.
 * Colors are "R G B" triplets so Tailwind can apply opacity modifiers.
 */
export const colors = {
  light: {
    background: "255 255 255",
    surface: "243 244 246",
    foreground: "17 24 39",
    muted: "75 85 99",
    border: "209 213 219",
    control: "107 114 128",
    primary: "15 118 110",
    "primary-foreground": "255 255 255",
    secondary: "229 231 235",
    "secondary-foreground": "17 24 39",
    danger: "185 28 28",
    "danger-foreground": "255 255 255",
    success: "21 128 61",
    "success-foreground": "255 255 255",
    warning: "180 83 9",
    "warning-foreground": "255 255 255",
    info: "29 78 216",
    "info-foreground": "255 255 255",
  },
  dark: {
    background: "11 18 32",
    surface: "22 31 49",
    foreground: "243 244 246",
    muted: "156 163 175",
    border: "55 65 81",
    control: "128 139 156",
    primary: "45 212 191",
    "primary-foreground": "4 47 46",
    secondary: "31 41 55",
    "secondary-foreground": "243 244 246",
    danger: "248 113 113",
    "danger-foreground": "69 10 10",
    success: "74 222 128",
    "success-foreground": "5 46 22",
    warning: "251 191 36",
    "warning-foreground": "69 26 3",
    info: "96 165 250",
    "info-foreground": "23 37 84",
  },
} as const;

export type ColorName = keyof (typeof colors)["light"];
export const colorNames = Object.keys(colors.light) as ColorName[];

/** Pairs of [text, background] that carry text and must meet WCAG AA (4.5:1). */
export const textContrastPairs: readonly (readonly [ColorName, ColorName])[] = [
  ["foreground", "background"],
  ["foreground", "surface"],
  ["muted", "background"],
  ["muted", "surface"],
  ["primary-foreground", "primary"],
  ["secondary-foreground", "secondary"],
  ["danger-foreground", "danger"],
  ["danger", "background"],
  ["primary", "background"],
  ["success-foreground", "success"],
  ["warning-foreground", "warning"],
  ["info-foreground", "info"],
  ["success", "background"],
  ["warning", "background"],
  ["info", "background"],
];

/**
 * Non-text pairs (form-control borders) that must meet WCAG 1.4.11 (3:1). `border` stays
 * a decorative token for card/divider lines and is deliberately not listed.
 */
export const nonTextContrastPairs: readonly (readonly [ColorName, ColorName])[] = [
  ["control", "background"],
  ["control", "surface"],
];

/** Placeholder text uses the `muted` token; these are the surfaces it sits on (4.5:1). */
export const placeholderContrastPairs: readonly (readonly [ColorName, ColorName])[] = [
  ["muted", "background"],
  ["muted", "surface"],
];

/** px (web) / dp (native). */
export const spacing = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32, 10: 40, 12: 48 } as const;

export const radius = { sm: 6, md: 10, lg: 16, full: 9999 } as const;

export const fontSize = {
  caption: [12, 16],
  body: [16, 24],
  lead: [18, 28],
  h3: [20, 28],
  h2: [24, 32],
  h1: [30, 38],
} as const;

/** Minimum interactive target (px / pt). */
export const MIN_TOUCH_TARGET = 44;

export function rgb(triplet: string): string {
  return `rgb(${triplet})`;
}

/** Relative luminance + contrast ratio per WCAG 2.x. */
export function contrastRatio(a: string, b: string): number {
  const lum = (t: string) => {
    const [r, g, bl] = t.split(" ").map((v) => {
      const c = Number(v) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    }) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}
