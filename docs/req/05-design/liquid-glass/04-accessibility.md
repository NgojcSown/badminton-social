# 04. Accessibility rules (mandatory)

Target: WCAG 2.2 AA. Every rule here is a requirement on the implementation tasks, not a guideline. Contrast numbers come from `tools/glass-contrast.mjs` (WCAG relative luminance, same formula as `contrastRatio` in `tokens.ts`).

## 1. Contrast on glass

Glass is translucent, so the pixels behind it change. We therefore compute against the **worst plausible backdrop** for each mode, not the average:

- Light mode worst case for dark text: black, brand teal, deep blue or amber behind a white tint (the tint over black yields mid grey).
- Dark mode worst case for light text: white, bright teal, yellow or pink behind a navy tint.

The rule is stated per level (see `03` §3 for the table):

| Level                         | Allowed on it                                                                         | Not allowed                                              |
| ----------------------------- | ------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| clear (40 %)                  | Nothing that carries meaning. Decorative only.                                        | Any text; icons without a solid control behind them.     |
| regular (72 %)                | `foreground` text and icons: **8.94:1** light, **5.93:1** dark.                       | `muted`, `primary`, status colours as text (fail 4.5:1). |
| strong (92 %)                 | `foreground`, `muted` (6.34 / 5.14), `primary` (4.59 / 7.01), `danger` (5.43 / 4.72). | n/a                                                      |
| solid card / canvas / card-rt | All roles. Includes `muted` 7.02 / 7.65 on canvas, `control` borders ≥ 4.2:1.         | n/a                                                      |

Further rules:

1. **Text ≥ 4.5:1, large text (≥ 24 px or ≥ 18.66 px bold) and UI components ≥ 3:1**, in light and dark, over the worst backdrop. Components = icons that carry meaning, control borders, focus rings, selected states.
2. **Controls on glass are solid.** A button, chip, input or segment that sits on glass has a solid fill (`card`, `secondary` or `primary`) and a `control` border ≥ 3:1. Only decorative edges are translucent.
3. **Placeholder text** (`muted`) only on solid input surfaces (UX-020), never directly on glass.
4. **Selection is never colour-only or blur-only.** Active tab = solid teal capsule + white text. Win/Loss = icon + word. Unread = "Mới/New" text chip + bold. Slot states = icon + word ("Còn trống", "Đang giữ chỗ", "Hết chỗ").
5. **Focus ring** 3 px teal (`primary`) with 2 px offset, visible on glass and solid (dark: `45 212 191`, ≥ 3:1 against both); never removed.
6. **Images behind glass:** a bar over a photo (court hero) uses `strong`, or a scrim of `foreground`-inverse at 35 % under `regular`. Verified per screen with a black and a white test image.
7. **CI check:** add `glassTextPairs` and the solid pairs to the existing contrast unit test, so a token edit that breaks a pair fails `pnpm verify`.

## 2. Reduce transparency and weak or costly blur

Glass must always have a **solid fallback** that is complete, not a degraded look: all text rules still hold and nothing is lost.

| Trigger                  | Platform                                    | Detection                                                                                                                                                                          |
| ------------------------ | ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| OS "Reduce Transparency" | iOS                                         | `AccessibilityInfo.isReduceTransparencyEnabled()` + change event                                                                                                                   |
| OS "Reduce Transparency" | macOS/iPadOS Safari, Chrome (≥ 118, verify) | CSS `@media (prefers-reduced-transparency: reduce)`                                                                                                                                |
| Blur unsupported         | Web                                         | `@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)))`                                                                                             |
| Blur weak or costly      | Android, low-end devices                    | No OS flag: default **off** on Android; opt-in only after the perf spike (`06`)                                                                                                    |
| User choice              | All                                         | Setting "Giảm trong suốt / Reduce transparency" in Settings (SCR-05), stored on the device and in the profile; sets `data-transparency="reduced"` on web, a context flag on mobile |

Fallback rendering: every `glass-*` level becomes `card-rt` at 100 % opacity with a 1 px border (`15 23 42` at 16 % light, white at 22 % dark), the same shadow, and no blur. Mockups: `feed-*-mobile-rt.png`, `shell-*-mobile-dark-rt.png`. Contrast on the fallback surface (computed): `foreground` 17.74 light / 13.23 dark, `muted` 7.56 / 5.74, `primary` 7.82 dark, `control` 4.83 / 4.22.

Heavy Android devices, battery saver and thermal throttling should also switch to the fallback (CTO to decide whether to read the Android battery-saver state; optional).

## 3. Reduce motion

- Respect `prefers-reduced-motion` (web) and `AccessibilityInfo.isReduceMotionEnabled()` (mobile); re-read on change.
- Under reduced motion: no scale, slide, parallax, spring overshoot or large-title collapse animation; state changes use a 100 ms fade or none; skeleton shimmer is replaced by a static placeholder; map camera moves jump instead of fly.
- No auto-playing animation longer than 5 seconds; nothing flashes more than 3 times per second.

## 4. Dynamic Type and text scaling

- **Body and content text scales fully** (no `allowFontScaling={false}` for content). Current mobile code sets `tabBarAllowFontScaling: false` (`apps/mobile/app/(tabs)/_layout.tsx:125`); this proposal replaces it with a capped multiplier (below).
- **Tab bar, header title and chips:** `maxFontSizeMultiplier = 1.35` (Apple caps tab labels too). Every item keeps an `accessibilityLabel` with the full name so VoiceOver/TalkBack is unaffected by the cap.
- **No fixed heights** on glass bars, sheets, chips or buttons: use `minHeight` and padding. At large sizes the tab bar grows (mockup `shell-*-mobile-ax.png`, body at 200 %) and chips and segmented controls wrap or scroll.
- **Test sizes:** iOS Dynamic Type at default, XL, and the largest accessibility size (AX5, about 310 %); Android font scale 1.0 and 2.0; web zoom 200 % and 320 px reflow (WCAG 1.4.10). Nothing is clipped and no horizontal scroll except designed chip rows.
- At accessibility sizes the sheet (court preview) goes full height and the page behind it is inert.

## 5. Touch, keyboard, screen reader

- Every interactive element ≥ 44 × 44 pt (web: aim 44 px; hard floor 24 px per WCAG 2.5.8 and ITA-87). Floating bars keep 8 px between targets.
- Floating glass bars must not cover focused content: use scroll padding (`scroll-padding-top` 88 px, bottom inset equal to tab bar height) so focus and "scroll into view" land clear of the bars.
- The skip link (ITA-80) remains the first tab stop and appears above the glass bar.
- Sheets and dialogs: focus trap on web, `accessibilityViewIsModal` on iOS, Escape and swipe-down to close, return focus to the trigger.
- Glass is invisible to assistive tech: no information lives only in blur, translucency or the specular edge.
- Language: `lang="vi|en"` on `<html>`; Vietnamese strings are never truncated to fit a pill; they wrap.
