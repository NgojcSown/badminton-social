/**
 * Single source of truth for design tokens. Everything else (Tailwind preset for web,
 * NativeWind preset for mobile, /dev/ui swatches, contrast tests) derives from this file.
 * Colors are "R G B" triplets so Tailwind can apply opacity modifiers.
 */
export const colors = {
  light: {
    canvas: "244 247 248",
    card: "255 255 255",
    "card-rt": "255 255 255",
    "glass-tint": "255 255 255",
    "glass-edge": "255 255 255",
    "wash-a": "15 118 110",
    "wash-b": "6 182 212",
    "wash-c": "99 102 241",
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
    canvas: "8 13 24",
    card: "22 31 49",
    "card-rt": "30 41 62",
    "glass-tint": "22 31 49",
    "glass-edge": "255 255 255",
    "wash-a": "45 212 191",
    "wash-b": "56 189 248",
    "wash-c": "129 140 248",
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

/** Opaque-surface text pairs for the Liquid Glass canvas, card and reduced-transparency fallback. */
export const glassSolidTextPairs: readonly (readonly [ColorName, ColorName])[] = [
  ["foreground", "canvas"],
  ["muted", "canvas"],
  ["primary", "canvas"],
  ["foreground", "card"],
  ["muted", "card"],
  ["foreground", "card-rt"],
  ["muted", "card-rt"],
  ["primary", "card-rt"],
  ["success", "card"],
  ["warning", "card"],
  ["info", "card"],
  ["danger", "card"],
];

/** Form-control borders on the new solid surfaces (3:1). */
export const glassSolidNonTextPairs: readonly (readonly [ColorName, ColorName])[] = [
  ["control", "canvas"],
  ["control", "card"],
  ["control", "card-rt"],
];

export const glass = {
  level: {
    clear: { alpha: 0.4, blur: 12, saturate: 1.6, iosIntensity: 40 }, // no text
    subtle: { alpha: 0.4, blur: 12, saturate: 1.6, iosIntensity: 40 }, // alias of clear
    regular: { alpha: 0.72, blur: 20, saturate: 1.6, iosIntensity: 60 }, // foreground only
    strong: { alpha: 0.92, blur: 28, saturate: 1.6, iosIntensity: 80 }, // all text roles
  },
  edgeAlpha: { light: 0.65, dark: 0.16 },
  /** Border of the solid fallback (RGB triplet + alpha) when transparency is reduced. */
  fallbackEdge: {
    light: { rgb: "15 23 42", alpha: 0.16 },
    dark: { rgb: "255 255 255", alpha: 0.22 },
  },
  /** Wash alphas per scheme for [wash-a, wash-b, wash-c]. */
  washAlpha: { light: [0.16, 0.14, 0.1], dark: [0.16, 0.12, 0.16] },
  /** Max simultaneous blurred layers per screen. */
  maxBlurLayers: 3,
} as const;
export type GlassLevel = keyof typeof glass.level;

/** [text colour, glass level, minimum ratio] against the worst backdrop. Muted text only on strong. */
export const glassTextPairs = [
  ["foreground", "regular", 4.5],
  ["foreground", "strong", 4.5],
  ["muted", "strong", 4.5],
  ["primary", "strong", 4.5],
  ["danger", "strong", 4.5],
] as const;

/** Text roles that must NOT be used on a level (they fail 4.5:1 on the worst backdrop). */
export const glassForbiddenText = {
  clear: ["foreground", "muted", "primary", "danger"],
  regular: ["muted", "primary", "danger"],
  strong: [],
} as const;

/** Worst plausible backdrops (RGB triplets) per scheme, from tools/glass-contrast.mjs. */
export const glassWorstBackdrops = {
  light: ["0 0 0", "15 118 110", "255 255 255", "30 64 175", "180 83 9"],
  dark: ["255 255 255", "45 212 191", "0 0 0", "250 204 21", "236 72 153"],
} as const;

/** px (web) / dp (native). */
export const spacing = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32, 10: 40, 12: 48 } as const;

export const radius = {
  sm: 6,
  md: 10,
  input: 14,
  lg: 16,
  card: 20,
  panel: 28,
  sheet: 32,
  full: 9999,
} as const;

export const elevation = {
  e1: {
    light: "0 1px 2px rgb(15 23 42/.06), 0 4px 12px rgb(15 23 42/.06)",
    dark: "0 1px 2px rgb(0 0 0/.3), 0 4px 12px rgb(0 0 0/.25)",
    android: 2,
  },
  e2: {
    light: "0 8px 24px rgb(15 23 42/.12), 0 2px 6px rgb(15 23 42/.08)",
    dark: "0 8px 24px rgb(0 0 0/.45), 0 2px 6px rgb(0 0 0/.3)",
    android: 6,
  },
  e3: {
    light: "0 -12px 40px rgb(15 23 42/.18), 0 -2px 8px rgb(15 23 42/.08)",
    dark: "0 -12px 40px rgb(0 0 0/.55), 0 -2px 8px rgb(0 0 0/.3)",
    android: 12,
  },
} as const;

export const motion = {
  duration: { fast: 120, base: 220, slow: 360, reduced: 100 },
  easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
  spring: { damping: 20, stiffness: 220, mass: 1 },
  pressScale: 0.97,
} as const;

export const fontSize = {
  caption: [12, 16],
  label: [14, 20],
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

/** Blend a tint over a backdrop at the given alpha (rounded to 8-bit), as the worst-case tests do. */
export function over(tint: string, alpha: number, backdrop: string): string {
  const t = tint.split(" ").map(Number);
  const b = backdrop.split(" ").map(Number);
  return t.map((c, i) => Math.round(c * alpha + (b[i] as number) * (1 - alpha))).join(" ");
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
