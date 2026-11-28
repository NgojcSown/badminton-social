# 02. Design direction: Liquid Glass for the Badminton Social Network

## 1. Principles

1. **Content first.** Glass is the navigation and control layer that floats above content. Reading surfaces (posts, forms, tables, reviews, chat bubbles) are solid.
2. **Glass has a job.** It marks what floats: bars, sheets, menus, floating buttons, map controls. A card that does not float is not glass.
3. **Legibility is not negotiable.** Every glass level has a text rule (below) backed by a computed contrast table (`04-accessibility.md`, `tools/glass-contrast.mjs`).
4. **Restrained colour.** One brand hue (teal). Semantic colours only for status. The backdrop wash is decorative.
5. **One system, two renderers.** Same tokens; web renders with CSS `backdrop-filter`, mobile with native blur or a solid fallback (`06-feasibility.md`).

## 2. Layers

| Layer        | z   | What                                                                                                                     | Surface                                                      |
| ------------ | --- | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------ |
| 0 Canvas     | 0   | Page background: `canvas` colour plus a soft three-colour wash (teal, cyan, indigo at 10–16 % in light, 12–16 % in dark) | Solid + gradient                                             |
| 1 Content    | 1   | Cards, lists, forms, tables, bubbles, images                                                                             | **Solid** `card` (white / dark navy), radius 20, `e1` shadow |
| 2 Navigation | 2   | Header, tab bar, web top bar, segmented control, sticky action bar                                                       | Glass **regular**                                            |
| 3 Floating   | 3   | Bottom sheets, popovers, dialogs, map panel and marker card, context menus                                               | Glass **strong**                                             |
| 4 Prominent  | 4   | Primary action buttons, FAB, active tab                                                                                  | Solid teal with gloss highlight (not blur)                   |

## 3. Where glass is used, and where it is not

| Element                                                    | Glass?  | Level                                       | Notes                                                                                                                                                                           |
| ---------------------------------------------------------- | ------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mobile tab bar                                             | Yes     | regular                                     | Floating capsule, inset 14 px, radius 34, 5 tabs, labels in `foreground`. Active tab = solid teal capsule with white text (so selection is not a colour-only or blur-only cue). |
| Mobile header                                              | Yes     | regular                                     | Title in `foreground`. Large title collapses on scroll. Back is an arrow button (solid secondary).                                                                              |
| Web top bar                                                | Yes     | regular                                     | Floating, inset 16, radius 32, fixed 64 px height. 6 links, bell, language, avatar menu.                                                                                        |
| Bottom sheets, popovers, dialogs, menus                    | Yes     | strong                                      | Court preview sheet, confirm dialog, "⋯" menus, avatar menu. May carry muted text and primary links.                                                                            |
| Sticky action bars (booking summary, court "Đặt sân")      | Yes     | strong                                      | Carries price text.                                                                                                                                                             |
| Map controls (search, filters, panel, marker card)         | Yes     | strong, **no blur over the map by default** | See `06`.                                                                                                                                                                       |
| Segmented control                                          | Yes     | regular                                     | Labels in `foreground`; selected segment is a solid pill.                                                                                                                       |
| Floating action button                                     | No blur | solid teal                                  | Highlight edge and shadow give the glass feel.                                                                                                                                  |
| Cards (post, session, tournament, court, notification row) | **No**  | solid `card`                                | Long and mixed text.                                                                                                                                                            |
| Forms, inputs, selects, checkboxes, dropdown lists         | **No**  | solid `card`, border `control` ≥ 3:1        |                                                                                                                                                                                 |
| Tables, rankings, admin screens                            | **No**  | solid                                       |                                                                                                                                                                                 |
| Chat bubbles                                               | **No**  | solid                                       | Own = solid teal, other = solid card. Composer bar = glass strong.                                                                                                              |
| Images and avatars                                         | No      | n/a                                         |                                                                                                                                                                                 |
| Toasts                                                     | Yes     | strong                                      |                                                                                                                                                                                 |

**Cap:** at most **3 blurred layers on screen** at once (for example header, tab bar, one sheet). Never nest glass in glass; a control on a glass bar is solid.

## 4. Glass levels (values: `03-token-proposal.md`)

| Level   | Tint opacity | Blur  | Saturate | Text allowed                                                      |
| ------- | ------------ | ----- | -------- | ----------------------------------------------------------------- |
| clear   | 40 %         | 12 px | 1.6      | **None.** Decorative or behind a solid control only.              |
| regular | 72 %         | 20 px | 1.6      | `foreground` text and icons only; no `muted`, no coloured text.   |
| strong  | 92 %         | 28 px | 1.6      | All text roles: `foreground`, `muted`, `primary`, status colours. |

Glass anatomy: tint fill, 1 px specular border (white 65 % light, white 16 % dark), inset 1 px top highlight, drop shadow (`e2` for bars, `e3` for sheets). Highlight and border are decorative; controls inside use `control` borders.

## 5. Shape

Radii: card 20, panel 28, sheet 32 (top corners), tab bar and top bar full-height pill (34 / 32), buttons and chips full pill, inputs 14, avatar full, image inside card 16. Large radii are concentric: inner radius = outer radius − padding.

## 6. Depth and shadow

Three elevations. `e1` cards (soft, 2 layers), `e2` floating bars and panels, `e3` sheets (upward). Dark mode uses black at higher opacity, because light shadows vanish on navy. On Android the solid fallback maps to platform `elevation` 2 / 6 / 12.

## 7. Motion

- Durations: fast 120 ms (press, chip), base 220 ms (sheet, menu, tab indicator), slow 360 ms (hero, large-title collapse).
- Easing: `cubic-bezier(0.2, 0.8, 0.2, 1)` on web; spring (damping 20, stiffness 220) via Reanimated on mobile.
- Press: scale 0.97 + highlight brightens. Tab indicator slides between tabs. Sheet rises with spring; header gains tint opacity as content scrolls under it (0 → regular over 24 px).
- Never animate blur radius or backdrop alpha continuously (expensive); crossfade between two fixed states.
- **Reduce motion:** replace slide and scale with a 100 ms fade; no parallax, no spring overshoot; no shimmer on skeletons (static placeholder).

## 8. Light and dark

- Light: canvas `244 247 248`, glass tint white, ink `17 24 39`.
- Dark: canvas `8 13 24`, glass tint `22 31 49`, ink `243 244 246`. Wash stronger (16 %) because dark glass reads flat without colour behind it. Specular border lower (16 %).
- Both follow the OS (`prefers-color-scheme`, `userInterfaceStyle: automatic`). There is no manual theme toggle in this proposal.

## 9. Brand colour

Keep teal. Reasons: it already passes AA as text on white (5.47:1) and as a button fill with white text (5.47:1); dark `45 212 191` is 10.4:1 on the dark canvas; teal reads well through blur; changing brand during the R1 stabilisation would touch every screenshot and string. What changes: teal buttons get a subtle top highlight and a coloured shadow; the wash adds cyan `6 182 212` and indigo `99 102 241` only behind content at ≤ 16 % opacity. Rejected: a second brand colour, gradients on text, rainbow edge effects.

## 10. Typography and language

System fonts only (SF on iOS, Roboto on Android, system-ui on web): free, and Vietnamese diacritics render correctly. No change to the size scale except two rules from R1: 14 px is the floor for anything actionable or stateful; 12 px only for timestamps. Large titles 30/38 bold with −0.02 em tracking. Vietnamese is 15–30 % longer than English: no fixed-width pills; tab labels may wrap to two lines; chips scroll.

## 11. Iconography

Stroke icons, 24 px grid, 1.8 px stroke, round caps (the mockups draw them inline in the Lucide style; Lucide is ISC licence). Mobile already has `@expo/vector-icons` (Feather and Ionicons sets, free), which is enough; no new icon dependency is needed.
