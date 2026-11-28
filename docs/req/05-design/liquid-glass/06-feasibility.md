# 06. Feasibility notes for CTO

CTO decides the technology. This is a proposal; nothing is installed. Facts about library versions and platform support are from my knowledge of the libraries and **must be confirmed in the spike (Phase 0)** against the repo's versions (Expo SDK `~58.1`, React Native `0.88`, Next `16.4`).

## 1. Current stack that matters

- Web: Next.js, Tailwind with the shared preset (`packages/ui/src/tailwind-preset.ts`), `maplibre-gl`, dark mode via `prefers-color-scheme`.
- Mobile: Expo with `expo-router` tabs, NativeWind 4, `react-native-reanimated` 4, `react-native-maps`, `@expo/vector-icons`, `react-native-screens`. No blur, gradient or bottom-sheet library today.

## 2. Element by element

| Glass element                                | Web (Next + Tailwind)                                                                                                                                      | Mobile (Expo / React Native)                                                                                                                                                                                             | New dependency                     |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------- |
| Top bar / header                             | CSS `backdrop-filter: blur(20px) saturate(1.6)` on a sticky or fixed element; `-webkit-` prefix for Safari. Utility class `glass-regular` from the preset. | iOS: `BlurView` from `expo-blur` as `headerBackground` with `headerTransparent: true`, or a custom header component. Android: solid `card-rt` by default.                                                                | `expo-blur` (Expo-maintained, MIT) |
| Tab bar                                      | n/a (web uses the top bar)                                                                                                                                 | `expo-router` `Tabs` with custom `tabBar` prop: absolutely positioned capsule; iOS `BlurView` background; Android solid. Active capsule is a plain `View`. Bottom inset from `react-native-safe-area-context` (present). | `expo-blur`                        |
| Bottom sheet (court preview, menus, confirm) | Dialog element or portal with `glass-strong`; on desktop a popover.                                                                                        | Start with RN `Modal` plus a Reanimated translate; consider `@gorhom/bottom-sheet` (MIT) if snap points and gestures are needed. Background = `BlurView` (iOS) or solid.                                                 | optional `@gorhom/bottom-sheet`    |
| Cards, forms, tables, bubbles                | Solid; no cost.                                                                                                                                            | Solid; no cost.                                                                                                                                                                                                          | none                               |
| Floating action button, primary buttons      | Solid teal, `box-shadow`, 1 px inner highlight.                                                                                                            | Solid teal; highlight as an inner border and a top `LinearGradient`-free overlay (a 1 px light `View`).                                                                                                                  | none                               |
| Canvas wash                                  | Three CSS `radial-gradient`s on `body` (cheap, static).                                                                                                    | Static image or SVG at low resolution; or `expo-linear-gradient`. Prefer one pre-rendered PNG/WebP per scheme (≈ 20–40 KB), no dependency.                                                                               | none (or `expo-linear-gradient`)   |
| Map controls over the map                    | Floating panel with **`strong` and no `backdrop-filter`** (opaque 92 %).                                                                                   | Same: strong tint without blur over `react-native-maps`.                                                                                                                                                                 | none                               |
| Press, sheet, tab and header-tint motion     | CSS transitions, `prefers-reduced-motion`.                                                                                                                 | Reanimated 4 (already present).                                                                                                                                                                                          | none                               |
| Native iOS 26 "real" Liquid Glass            | n/a                                                                                                                                                        | Optional: Expo ships `expo-glass-effect` (`GlassView`) for iOS 26+, to my knowledge; verify it exists for SDK 58. Use it only where available, with `BlurView` as the fallback for older iOS.                            | `expo-glass-effect` (optional)     |

## 3. Performance

**Web**

- `backdrop-filter` forces a compositing layer and re-blurs whatever is behind it when that content changes. Cost grows with blurred area and radius. Budget: **≤ 3 blurred layers per viewport**, radius ≤ 28 px, never blur large list items, never animate the blur radius.
- A blurred panel over a **WebGL canvas** (MapLibre) re-blurs on every pan frame. Hence "no blur over the map": use the opaque `strong` tint there. Measure on a mid-range laptop and a mid-range phone browser.
- Sticky header + blur while scrolling long feeds is the common case; test a 200-post feed for dropped frames (Chrome performance panel, target ≥ 55 fps).
- Fallbacks: `@supports not (backdrop-filter …)`, `prefers-reduced-transparency`, `data-transparency="reduced"`. Safari needs `-webkit-backdrop-filter`.

**iOS**

- `UIVisualEffectView` (what `BlurView` uses) is GPU-composited and cheap for a header and tab bar. Keep to the 3-layer cap. Avoid a `BlurView` per list row.

**Android**

- Blur on Android is the weak point: `expo-blur` offers an experimental blur method on Android that works but has a real cost on mid-range devices, and results differ by OS version. **Recommendation: ship Android with the solid fallback.** Run a spike to see whether the experimental blur holds 60 fps on a mid-range device (for example API 31+ with a low-end SoC) before enabling it behind a setting.
- The fallback is not a degraded design: mockups `*-rt.png` show the solid version of the same screens, and it is a complete state from day one.

**Bundle / dev cost**

- Web: no new JavaScript; CSS only (a few hundred bytes of preset output).
- Mobile: `expo-blur` is a small native module in the Expo ecosystem; requires a dev build or Expo Go support (confirm for SDK 58). Check it works in the current Expo Go flow the board uses for simulator tests.

## 4. Risks and mitigations

| Risk                                                   | Mitigation                                                                               |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| Android blur cost or inconsistency                     | Solid default on Android; spike; setting.                                                |
| Contrast regressions from varied backdrops             | Level rules + token tests + two-image screenshot test (`04` §1).                         |
| Glass hides content under bars (focus, last list item) | Scroll padding and bottom insets equal to bar height.                                    |
| Over-use makes the app slow and noisy                  | 3-layer cap; glass allowed only on the layers in `02` §3.                                |
| Tasks in flight hard-code colours                      | Add "tokens only" to open task acceptance criteria.                                      |
| Vietnamese text longer in pills                        | `minHeight`, wrapping, 1.35 cap on chrome, ax-size screenshot (`shell-*-mobile-ax.png`). |
| Expo Go / dev-build differences                        | Spike in Phase 0 on the board's simulator flow.                                          |

## 5. Dependencies proposed (none installed)

| Package                | Why                                 | Required?                                                         |
| ---------------------- | ----------------------------------- | ----------------------------------------------------------------- |
| `expo-blur`            | iOS blur for header, tab bar, sheet | Yes for iOS glass; skip and everything runs on the solid fallback |
| `expo-glass-effect`    | Native iOS 26 glass                 | Optional, only if confirmed for SDK 58                            |
| `@gorhom/bottom-sheet` | Snap-point sheet                    | Optional                                                          |
| `expo-linear-gradient` | Wash and button gloss               | Optional (a pre-rendered image avoids it)                         |

All are free and open source. No paid assets or fonts. No account is needed.
