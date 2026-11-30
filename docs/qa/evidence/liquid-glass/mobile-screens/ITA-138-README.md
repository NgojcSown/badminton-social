# ITA-138 mobile profile, tournaments, rankings, clubs, sessions, find, more (Liquid Glass)

Changes: canvas background, solid `bg-card` / `rounded-card` cards, pill chips and inputs, LanguageSwitcher on tokens, native `StatusChip` (icon + text, `@bsn/ui/native`) on tournament list/detail/matches, profile actions row under the name with a ⋯ menu (sign out, delete account). Auth, onboarding and reset-password had no literal colours or glass: unchanged.

Metro check: `expo start --port 8082`, iOS bundle requested (`/.expo/.virtual-metro-entry.bundle?platform=ios&dev=true`): HTTP 200, 1904 modules, 0 `error` lines in the Metro log.

## Screenshot matrix

Pending board check at final verification (iOS simulator, Expo Go, Metro 8082).

| Screen | vi light | vi dark | en light | en dark |
| --- | --- | --- | --- | --- |
| profile (vs mockup `profile-*-mobile*.png`) | pending | pending | pending | pending |
| tournaments (vs mockup `tournaments-*-mobile*.png`) | pending | pending | pending | pending |
| rankings, clubs, club, session, find, more, player, tournament | pending (one each) | | | |

Save as `<screen>-<lang>-<scheme>.png`.
