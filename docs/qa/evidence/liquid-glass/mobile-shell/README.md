# ITA-132 mobile shell evidence

Captures: iPhone 17 simulator, iOS 26.2, Expo Go, Metro on port 8082. Mockups: `docs/req/05-design/liquid-glass/mockups/png/`.
Naming: `<screen>-<locale>-<light|dark>[-rt][-DTmax].png`. `rt` = reduced transparency, `DTmax` = largest Dynamic Type.

## Pairing with mockups

| Capture | Mockup |
| --- | --- |
| `<screen>-{vi,en}-light.png` | `shell-{vi,en}-mobile.png` (feed: `feed-{vi,en}-mobile.png`; courts: `courts-*`; messages: `messages-*`; profile: `profile-*`; notifications: `notifications-*`) |
| `<screen>-{vi,en}-dark.png` | `shell-{vi,en}-mobile-dark.png`, same screen mockups with `-dark` |
| `<screen>-{vi,en}-{light,dark}-rt.png` | `shell-{vi,en}-mobile-dark-rt.png`, `feed-{vi,en}-mobile-rt.png` (no other `-rt` mockups exist) |
| `<screen>-{vi,en}-*-DTmax.png` | `shell-{vi,en}-mobile-ax.png` |
| `find-*` | no dedicated mockup; use the shell mockup for the chrome |

Known deviation: on a simulator without the native glass view in Expo Go, chrome renders as BlurView + strong tint (iOS) or the solid card-rt fallback, so it is less refractive than the mockups.

## Coverage (captured) and gaps — pending board check at final verification

Per the board decision on ITA-132, the typed/tapped simulator flows and the Android emulator check do not block this task; the board runs them once at final verification.

Complete for light, dark, rt, DTmax where listed in the folder: courts, feed, find, messages (see exceptions).
Missing, not yet captured:
- notifications: vi dark; all rt cases; all DTmax cases; en-light/en-dark/vi-light exist
- profile: dark; en rt; en and vi DTmax; en-light, vi-light, vi-light-rt exist
- find: vi rt; courts: vi rt; messages: vi dark rt
- report sheet and "⋯" menu screenshots; Android solid-fallback screenshot

## Sheets and "⋯" menus (scope item 6) — finding

The report action (`components/feed/ReportAction.tsx`), the chat/player "⋯" menus (`app/chat/[id].tsx`, `app/player/[id].tsx`) and the delete/leave confirmations are `Alert.alert` calls. They are drawn by the OS (UIAlertController on iOS 26 uses system Liquid Glass automatically; Android uses a solid system dialog), so `GlassView strong` cannot and need not be applied, and behaviour is unchanged as required. No custom sheet exists in the app. The only custom pickers (`RegionPicker`, `LanguageSwitcher`) use solid token cards.

## Launch check (this session)

Metro `expo start --port 8082` on iPhone 17: bundle succeeded (2130 modules), the sign-in screen rendered, 0 `ERROR` lines in the Metro log, one existing `ImageBackground` deprecation WARN. Tabs, bell, avatar and pushed screens were NOT driven: the agent environment has no way to tap or type in the simulator (no idb/cliclick, Simulator.app not scriptable), and the app needs a signed-in session.

## Exact steps for the board / QC to finish the matrix

1. `pnpm --filter mobile start --port 8082`, press `i` (iPhone 17), sign in with a seeded account.
2. Open each of Feed, Find, Courts, Messages, Clubs, the bell, the avatar (Profile) and one pushed screen (e.g. a court); watch the Metro log and screen for red screen / `ERROR`.
3. Appearance: `xcrun simctl ui booted appearance dark|light`. Text size: `xcrun simctl ui booted content_size accessibility-extra-extra-extra-large`. Reduced transparency: Profile > Display > "Reduce transparency" toggle (or Settings > Accessibility > Display & Text Size). Language: language switcher on Profile.
4. Capture with `xcrun simctl io booted screenshot <name>.png` into this folder for the missing cases above; also the report alert (Feed > Report) and a "⋯" alert (chat or player).
5. Android: `pnpm --filter mobile android` on an emulator (no Android SDK exists in the agent environment); capture the tab bar and a header to confirm the solid fallback.

## Android solid fallback

No emulator is installed and none will be in this phase. Covered by the unit test `is solid on Android and when transparency is reduced, even if opaque is asked` in `packages/ui/test/native-glass.test.ts` (`pickGlassMode`: Android → solid). On-device check: pending board check at final verification.

## Checked in this phase

`pnpm verify` green, Metro bundles with no ERROR, sign-in screen renders, tokens only in `GlassView` and the shell components.
