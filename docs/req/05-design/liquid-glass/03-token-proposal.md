# 03. Token proposal (diff against `packages/ui/src/tokens.ts`, not applied)

Base: `tokens.ts` at commit `90e63c3` (ITA-83). Engineer is still changing the file; I have not edited it. This is a description of a diff for the Phase 1 task. All proposed values pass the checks in `tools/glass-contrast.mjs` (run it; it exits non-zero on failure).

Convention kept: colours are `"R G B"` triplets so Tailwind and NativeWind can add opacity. Glass opacity is a separate number, not baked into the triplet, so one tint works at all three levels.

## 1. Colours: added to `colors.light` and `colors.dark`

| Token        | Light         | Dark          | Use                                                                                                                      |
| ------------ | ------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `canvas`     | `244 247 248` | `8 13 24`     | Page background under the wash. Replaces `background` for page backgrounds.                                              |
| `card`       | `255 255 255` | `22 31 49`    | Solid content surface (posts, lists, forms).                                                                             |
| `card-rt`    | `255 255 255` | `30 41 62`    | Opaque replacement for glass when transparency is off (dark is lighter than `card` so a floating layer still separates). |
| `glass-tint` | `255 255 255` | `22 31 49`    | Glass fill colour (alpha from `glass.level`).                                                                            |
| `glass-edge` | `255 255 255` | `255 255 255` | Specular border and top highlight colour (alpha: 0.65 light, 0.16 dark).                                                 |
| `wash-a`     | `15 118 110`  | `45 212 191`  | Wash teal (alpha 0.16).                                                                                                  |
| `wash-b`     | `6 182 212`   | `56 189 248`  | Wash cyan (alpha 0.14 light / 0.12 dark).                                                                                |
| `wash-c`     | `99 102 241`  | `129 140 248` | Wash indigo (alpha 0.10 light / 0.16 dark).                                                                              |

Unchanged: `background`, `surface`, `foreground`, `muted`, `border`, `control`, `primary`, `secondary`, `danger`, `success`, `warning`, `info` and their `-foreground` pairs. Keep `background` and `surface` for existing screens; migrate page backgrounds to `canvas` and `Card` to `card` per screen in the rollout. `border` stays decorative for card edges (alpha 0.08 ink), `control` stays the form-control border.

## 2. New group: `glass`

```ts
export const glass = {
  level: {
    clear: { alpha: 0.4, blur: 12, saturate: 1.6, iosIntensity: 40 }, // no text
    regular: { alpha: 0.72, blur: 20, saturate: 1.6, iosIntensity: 60 }, // foreground only
    strong: { alpha: 0.92, blur: 28, saturate: 1.6, iosIntensity: 80 }, // all text roles
  },
  edgeAlpha: { light: 0.65, dark: 0.16 },
  /** Max simultaneous blurred layers per screen. */
  maxBlurLayers: 3,
} as const;
export type GlassLevel = keyof typeof glass.level;
```

`iosIntensity` is the 0–100 value for `expo-blur` `BlurView` (iOS only; Android uses the solid fallback, see `06`).

## 3. Contrast pair groups: new, tested like the existing ones

```ts
/** [text colour, glass level, minimum ratio] against the WORST backdrop (black/white/brand extremes). */
export const glassTextPairs = [
  ["foreground", "regular", 4.5],
  ["foreground", "strong", 4.5],
  ["muted", "strong", 4.5],
  ["primary", "strong", 4.5],
  ["danger", "strong", 4.5],
] as const;
```

Plus the solid pairs from `tools/glass-contrast.mjs`: `foreground|muted|primary` on `canvas`, `card`, `card-rt` (4.5), `control` on `canvas`/`card`/`card-rt` (3.0). Computed results, worst case, from the tool:

| Level          | Mode  | foreground | muted  | primary | danger |
| -------------- | ----- | ---------- | ------ | ------- | ------ |
| regular (72 %) | light | 8.94       | 3.81 ✗ | 2.76 ✗  | 3.26 ✗ |
| regular        | dark  | 5.93       | 2.57 ✗ | 3.50 ✗  | 2.36 ✗ |
| strong (92 %)  | light | 14.88      | 6.34   | 4.59    | 5.43   |
| strong         | dark  | 11.85      | 5.14   | 7.01    | 4.72   |

✗ = fails 4.5:1, so that role is **not allowed** on that level. This is why regular glass carries foreground text only. Clear glass (40 %) gives 3.09 / 2.24 for foreground and is decoration only.

## 4. Radii: changed `radius`

```diff
-export const radius = { sm: 6, md: 10, lg: 16, full: 9999 } as const;
+export const radius = { sm: 6, md: 10, input: 14, lg: 16, card: 20, panel: 28, sheet: 32, full: 9999 } as const;
```

`sm`, `md`, `lg`, `full` keep their values, so nothing existing moves. Tailwind keys: `rounded-input`, `rounded-card`, `rounded-panel`, `rounded-sheet`.

## 5. Elevation: new `elevation`

```ts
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
```

React Native iOS needs `shadowColor/Offset/Opacity/Radius` derived from these (one helper in `packages/ui/src/native`).

## 6. Motion: new `motion`

```ts
export const motion = {
  duration: { fast: 120, base: 220, slow: 360, reduced: 100 },
  easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
  spring: { damping: 20, stiffness: 220, mass: 1 },
  pressScale: 0.97,
} as const;
```

## 7. Type: changed `fontSize`

Add `label: [14, 20]` (R1 rule: 14 px floor for actionable and stateful text). `caption` (12/16) stays for timestamps only. Tab labels use `label`, capped at 1.35× scaling (see `04`).

## 8. Spacing and touch

No change to `spacing`. `MIN_TOUCH_TARGET = 44` stays and applies to every glass control. Optionally add `spacing[14] = 56` for tab bar item height.

## 9. Tailwind preset and CSS variables

The preset emits, per scheme: `--color-canvas`, `--color-card`, `--color-card-rt`, `--color-glass-tint`, `--color-glass-edge`, `--color-wash-a/b/c`, and one set of `--glass-<level>-alpha|blur`. Utilities: `bg-canvas`, `bg-card`, and component classes `glass-clear|regular|strong` (web) that combine tint, `backdrop-filter`, border, highlight and shadow. The reduced-transparency switch (`04` §2) sets `data-transparency="reduced"` on `<html>`; under it every `glass-*` class resolves to `bg-card-rt` with a border and no filter. Today dark mode is `prefers-color-scheme` only (`darkMode: "media"`), so the preset must also react to the `data-transparency` attribute independent of colour scheme.

## 10. What is deliberately not changed

`primary` (teal), status colours, `spacing`, `MIN_TOUCH_TARGET`, the body `fontSize` scale, and the existing `textContrastPairs` / `nonTextContrastPairs` / `placeholderContrastPairs` (extended, not replaced).
