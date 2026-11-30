# ITA-138 mobile profile, tournaments, rankings, clubs, sessions, find, more (Liquid Glass)

Status: code done, simulator screenshots **pending manual check** (not driven in this run).

Changes: canvas background, solid `bg-card` / `rounded-card` cards, pill chips (`border-control`), pill inputs on tournament forms, LanguageSwitcher moved from literal colours to tokens. Auth, onboarding and reset-password already had no literal colours or glass: unchanged.

Board steps (Expo Go, `pnpm --filter mobile start --port 8082`): open More, Profile, Tournaments (+detail), Rankings, Clubs (+detail), Find, a Session, a Player in vi/en, light/dark; compare `profile-*-mobile*.png`, `tournaments-*-mobile*.png`. Save as `<screen>-<lang>-<scheme>.png`.
