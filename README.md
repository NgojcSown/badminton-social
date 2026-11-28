# Badminton Social Network

A social network only for badminton players, available on **web and mobile**.

This repository is the primary workspace of the Paperclip project "Badminton Social Network"
in the IT Apartment organization. The agents (CEO, CTO, Engineer, QC, QA) work here.

## Quickstart (run everything locally)

Prerequisites: Node.js 24 (`.nvmrc`), pnpm 12.23.0 (`corepack enable`), Docker Desktop (running, at least 3 GB RAM). No cloud account, no API keys.

```bash
pnpm i
pnpm db:start     # first run pulls Docker images (a few minutes)
pnpm db:reset     # migrations + seed data (+ placeholder images); safe to run again, same result every time
cp .env.example apps/web/.env.local && cp .env.example apps/mobile/.env.local   # local demo anon key is preset
pnpm dev          # web + Metro (mobile)
```

That is 5 commands; `pnpm dev` starts everything. Web is `http://localhost:3000` (primary URL; use it in docs and bookmarks). `http://127.0.0.1:3000` works too (dev `allowedDevOrigins` and the Supabase redirect list allow both), but cookies are per host, so stay on one of them per session. Port 3100 is used by Paperclip on this machine; for a production build check use port 3200 (`PORT=3200 pnpm --filter web start`, E2E: `E2E_PORT=3200`).

| What                     | URL                                                  |
| ------------------------ | ---------------------------------------------------- |
| Web app                  | http://localhost:3000                                |
| Supabase Studio (DB)     | http://127.0.0.1:54323                               |
| Local mail inbox Mailpit | http://127.0.0.1:54324 (every auth email lands here) |
| API                      | http://127.0.0.1:54321                               |

**Mobile** (after `pnpm dev`, Metro is running; or `pnpm --filter mobile start`):

- iOS Simulator: press `i` in the Metro terminal. `127.0.0.1` works as is.
- Android emulator: press `a`; set `EXPO_PUBLIC_SUPABASE_URL=http://10.0.2.2:54321` in `apps/mobile/.env.local`.
- Real phone with Expo Go on the same Wi-Fi: set `EXPO_PUBLIC_SUPABASE_URL=http://<your LAN IP>:54321` (`ipconfig getifaddr en0`) in `apps/mobile/.env.local`, restart Metro with `--clear`, scan the QR code. Details in "Mobile on a real phone" below.

### Test accounts

Password for every account: `Password123!`. All are pre-confirmed and onboarded. Seed players `seed1@test.local` … `seed30@test.local` (odd = Hà Nội, even = TP.HCM, levels 1–7) share the password too.

| Email                | Role               | City | What to try                                                                                        |
| -------------------- | ------------------ | ---- | -------------------------------------------------------------------------------------------------- |
| `player1@test.local` | user               | HN   | The main demo user: busy feed, partners, clubs (owner of Cầu Giấy Smash), sessions, chats, invites |
| `player2@test.local` | user               | HCM  | English UI, members-only profile, owner of Sài Gòn Shuttle                                         |
| `player3@test.local` | user               | HN   | Owner of Hồ Tây Rally, hosts today's session, chats with player1 (image message)                   |
| `player4@test.local` | user               | HCM  | Beginner (level 2), owner of Quận 7 Feather; **blocked player5**                                   |
| `player5@test.local` | user               | HCM  | Level 7, owner of Thủ Đức Smashers; blocked by player4 (cannot message them)                       |
| `admin@test.local`   | admin / moderator  | HN   | Moderation queue (5 open reports), hide/remove content, warn/ban, court editor, audit log          |
| `owner@test.local`   | user + court owner | HN   | Owns the 3 `Demo ·` bookable venues: `/owner` console (calendar, courts, prices, settings)         |

### What to try (R1 flows)

1. **Auth and profile** — sign up a new email (confirmation link in Mailpit), go through onboarding; edit level, play style, area, privacy, avatar; follow/unfollow.
2. **Feed** — as player1: scroll the feed, post with up to 4 images, comment, like, report a post.
3. **Courts** — open the map: markers in Hà Nội and TP.HCM (68 sample courts), filters, court page with reviews (20 courts have reviews); add a review; suggest a court.
4. **Find partners** — search nearby players by level, style, availability; send a play invite (player1 has pending, accepted and declined invites).
5. **Clubs and sessions** — 6 clubs (3 per city). Join/leave a session, fill a full one to hit the waitlist (`Đánh đôi tối thứ 5` is full with 2 waiting), see the cost split, record a match result and confirm it from another account (`Doubles night (played)` has one confirmed and one pending result).
6. **Chat** — player1 ↔ player3 (text + image, unread badge), player1 ↔ seed7; send, read state, block/report from the chat.
7. **Notifications** — bell/inbox for player1 (unread and read items, realtime when another account acts).
8. **Moderation and safety** — as admin: work the queue; as player4: open the chat with player5 and see the block state on the chat `block-toggle` (there is no blocked-users list in settings); delete-account lives in settings.

### What to try (R2: tournaments)

9. **Tournaments** — open **Giải đấu / Tournaments** (web nav, mobile tab). Three seeded tournaments:
   - `Hà Nội Open 2026` (finished, HN): 8 singles, 2 groups + knockout, every result confirmed, champion shown, standings per group. Results are also in the match-results tables (`rating_input_matches`).
   - `Sài Gòn Mùa Mưa Cup` (in progress, HCM; organiser `player2`): 8 group matches confirmed, one score waiting for confirmation, one disputed (log in as `player2` and use "Organiser: set final score"), two ready to play. Players are `seed2/4/6/…@test.local`.
   - `Cầu Giấy Doubles Open` (registration open, HN doubles, level 2–6; organiser `player3`): 4 approved pairs, 1 pending pair to approve/reject, and `player1` has a partner invite to accept.
   - Create your own as `player1` (web: "Create a tournament", open registration), register players from other accounts (`seed1…seed8@test.local`), approve them, "Generate bracket and start", then enter a score as one player and confirm or dispute it as the opponent. Tournament creation is on web; mobile lists, registers, shows brackets and enters/confirms scores.

### What to try (R3: court booking)

10. **Book a court (player)** — as `player1`, open a `Demo ·` venue from **Courts** (`Demo · Sân Cầu Lông Cầu Giấy` or `Đống Đa` in HN, `Quận 1` in HCM). Pick a date, click one or more back-to-back free slots on one court (weekday 06–16h 70k/h, 16–22h 120k/h, weekend 100k/h; HCM +25%), **Giữ chỗ 10 phút**, choose **Trả tại sân** or **VietQR (mô phỏng)** and confirm. VietQR shows a QR built locally from a sample account plus **Tôi đã chuyển khoản**. Find it in **Lịch đặt sân** (`/bookings`); cancel is free until 6 h before play, after that the translated refusal appears. Tomorrow evening already has bookings (player1, player2, player3), so the grid is not empty.
11. **Run the venue (owner)** — as `owner@test.local`, open **Quản lý sân** (`/owner`): the calendar lists bookings and maintenance blocks per day (confirm a transferred payment, cancel, mark played or no-show once the slot started, block a unit for maintenance); the other tabs edit courts, weekday/time price bands (overlaps are refused), hours, slot length, cancel cutoff and the sample bank account.
12. **No double booking** — open the same free slot as `player1` and `player2` in two browsers: the first hold wins, the second gets "Khung giờ này vừa có người đặt". Holds expire after 10 minutes and free the slot. Concurrency is also tested against the DB: `SUPABASE_INTEGRATION=1 pnpm --filter @bsn/core test`.
13. **Notifications** — booking confirmed / cancelled (by player or owner) / transfer reported / payment confirmed reach the inbox of the right account.

### What to try (R3: mock online payment, sandbox only)

14. **Pay online (sandbox)** — as `player1`, hold a slot and choose **Thanh toán online (sandbox)** with **Đặt cọc 30%** or **Trả toàn bộ**, then **Tiếp tục thanh toán**. The page `/pay/checkout?payment=<id>` is labelled **SANDBOX – không dùng tiền thật** and has three buttons: **Thanh toán thành công** (booking becomes `confirmed`, payment `succeeded`), **Thanh toán thất bại** and **Hủy thanh toán** (the slot is released). You land on **Lịch đặt sân** with the result. No real money, merchant account or external payment API is involved: the buttons post an HMAC-signed event to the local Edge Function `payment-webhook`.
15. **Refund** — cancel a paid booking before the cutoff in `/bookings`: the payment becomes `refunded` (the deposit or the full amount that was paid) and the player gets a notification. The venue owner can also refund a paid payment from the **Thanh toán** tab.
16. **Reconciliation** — as `owner@test.local`, open `/owner/<venue>` → **Thanh toán**: payments by date and venue with totals (count, refunded, net), per-venue/status summary and **Xuất CSV**. As `admin@test.local`, `/admin/payments` shows every venue. The seed has succeeded (full and deposit), refunded and failed payments.
17. **Replay and bad signature** — `supabase/functions/payment-webhook` is idempotent (a second delivery of the same `event_id` changes nothing) and returns 401 for a bad signature; both are tested (`supabase/tests/payments.test.sql`, `SUPABASE_INTEGRATION=1 pnpm --filter @bsn/core test`).

Edge Function: `supabase start` lists the functions present at start. If you added or pulled `payment-webhook` after starting, run `pnpm exec supabase functions serve` (or restart the stack). The webhook secret defaults to a built-in dev value that only works against the local stack; to change it set `PAYMENT_WEBHOOK_SECRET` in `apps/web/.env.local` and `supabase/functions/.env`. A VNPay/PayOS sandbox adapter would implement `PaymentProvider` (`packages/core/src/payments.ts`); none is implemented.

Seed files: `supabase/seed*.sql` (loaded in the order listed in `supabase/config.jsonc`; `seed_r1.sql` consolidates the R1 data and `seed_tournaments.sql`, `seed_ratings.sql` and `seed_booking.sql` run last) and `scripts/seed-media.mjs` (uploads placeholder PNGs for seeded post and chat images; local stack only).

## Board brief

- A social network dedicated to badminton, nothing else.
- It must serve both web users and mobile users.

## Not decided yet

CEO and CTO propose these, and the board approves them:

- Target users and market (country, language, player level)
- MVP feature scope
- Tech stack, and how mobile is delivered (native, cross-platform or PWA)
- Hosting, budget and timeline

## Developer setup

Workspace scope for shared packages: `@bsn/*` (`@bsn/core`, `@bsn/i18n`, `@bsn/ui`, `@bsn/config`).
Shared packages export TypeScript source directly (no build step); Next.js uses `transpilePackages`, Metro compiles them.

### Prerequisites

- Node.js 24 (`.nvmrc`; `engines.node >=22`)
- pnpm 12.23.0 (pinned in `packageManager`)
- Docker Desktop (runs the local Supabase stack; give it at least 3 GB RAM)
- For mobile: Expo Go on a device, or Xcode iOS Simulator / Android Studio emulator

pnpm install: `corepack enable` is the normal route. If corepack cannot download pnpm (e.g. sandboxed agents), use
`npm i -g pnpm@12.23.0` (or `npm i -g pnpm@12.23.0 --prefix <dir>` and put `<dir>/bin` first on `PATH`; turbo spawns `pnpm` from `PATH`).

### Install and run

```bash
pnpm install
pnpm dev                    # all apps via turbo
pnpm --filter web dev       # http://localhost:3000
pnpm --filter mobile start  # Metro; press i / a, or scan the QR code with Expo Go
```

### Local database

Supabase runs entirely locally (Supabase CLI from `devDependencies` + Docker); no cloud account and no `supabase login`.

```bash
pnpm db:start    # start the stack (first run pulls images)
pnpm db:reset    # drop DB, apply supabase/migrations/*, load supabase/seed*.sql, upload placeholder seed images
pnpm db:test     # pgTAP tests in supabase/tests/
pnpm db:types    # regenerate packages/core/src/db/types.ts from the local DB
pnpm db:types:check  # fails if the committed types are stale (needs the stack running)
pnpm db:stop
pnpm exec supabase status   # URLs and keys to copy into .env.local
```

- API `http://127.0.0.1:54321`, Studio `http://127.0.0.1:54323`, Mailpit (all auth emails) `http://127.0.0.1:54324`, Postgres `127.0.0.1:54322`.
- Copy `ANON_KEY` from `supabase status` into `NEXT_PUBLIC_SUPABASE_ANON_KEY` / `EXPO_PUBLIC_SUPABASE_ANON_KEY`. Never use the service role key in client code.
- Low on RAM? `pnpm exec supabase start -x studio,imgproxy,edge-runtime,logflare,vector`.
- `supabase/seed.sql` has one section per area (regions now; users, courts, clubs are appended by later tasks).
- Regions: 52 districts (Hà Nội 30, TP.HCM 22) from the GSO administrative codes, pre-2025 district level.

Try signup (creates one `profiles` row; locale comes from `data.locale`, default `vi`):

```bash
curl -X POST http://127.0.0.1:54321/auth/v1/signup \
  -H "apikey: $ANON_KEY" -H 'Content-Type: application/json' \
  -d '{"email":"me@example.com","password":"password123","data":{"locale":"en","display_name":"Me"}}'
```

### Local mail inbox (confirmation and reset emails)

Sign-up needs email confirmation and no real email is ever sent: every auth email lands in **Mailpit** at
`http://127.0.0.1:54324` (the `MAILPIT_URL` line of `pnpm exec supabase status`; its JSON API is `/api/v1/messages`).
Open the message and click the link:

- Web (the sign-up/reset was started in the browser): the link goes straight to `http://localhost:3000/auth/confirm?token_hash=...&type=signup|recovery` (sets the session, then `/feed` or `/reset-password`).
- Mobile: the app passes a deep link as `redirectTo` (`Linking.createURL`: `exp://<host>:8081/--/auth/confirm` in Expo Go, `badminton-social://auth/confirm` in a dev build). Mail templates cannot link to a non-http scheme (Go's template sanitiser turns it into `#ZgotmplZ`), so the mail links to the web app's bridge page
  `http://127.0.0.1:3000/auth/mobile?token_hash=...&type=...&redirect=exp%3A%2F%2F...`, which forwards to the deep link. The bridge only forwards to `badminton-social://auth/confirm` and `exp://<localhost or private-LAN IP>/--/auth/confirm` (no open redirect). The web app (`pnpm dev`) must be running.
  - iOS Simulator: `xcrun simctl openurl booted "<link from Mailpit>"` (Safari then asks "Open in Expo Go?", tap Open), or open Mailpit in the simulator's Safari and tap the link.
  - Android emulator: `adb shell am start -a android.intent.action.VIEW -d "<link>"`.
  - Real phone: the link host is `site_url` (`127.0.0.1`), which the phone cannot reach. Open the mail in your computer's browser instead, or replace `127.0.0.1` in the link by your LAN IP in the phone's browser.
- After editing `supabase/templates/*.html` run `docker restart supabase_auth_badminton-social` (or `pnpm db:stop && pnpm db:start`) so Auth reloads them.
- Email templates are in `supabase/templates/` (bilingual vi/en).

### Mobile on a real phone (Expo Go, same Wi-Fi)

The phone cannot reach `127.0.0.1` of your computer. Use the computer's LAN IP (e.g. `ipconfig getifaddr en0`) in `apps/mobile/.env.local`:

```bash
EXPO_PUBLIC_SUPABASE_URL=http://192.168.1.23:54321   # your LAN IP
EXPO_PUBLIC_SUPABASE_ANON_KEY=<ANON_KEY from supabase status>
```

Then `pnpm --filter mobile start` and scan the QR code with Expo Go. Restart Metro after editing `.env.local` (`--clear`).
The Supabase API listens on all interfaces by default (Docker publishes `54321`); allow it through the macOS firewall if the phone
times out. iOS Simulator and Android emulator: `127.0.0.1` works for iOS; the Android emulator needs `http://10.0.2.2:54321`.
Email links are opened from Mailpit as described above. Expo Go URLs (`exp://`) are allowed in `additional_redirect_urls`.

### Auth

- Web: `@supabase/ssr` cookie session, `apps/web/proxy.ts` (Next 16 "proxy", formerly middleware) refreshes it and redirects signed-out
  visitors of every route except `/sign-in`, `/sign-up`, `/forgot-password`, `/reset-password`, `/auth/*` (and `/dev/*`) to
  `/sign-in?next=<route>`; after sign-in the user returns to `next` (same-origin paths only).
- Mobile: session persisted in `expo-secure-store` (chunked), expo-router `Stack.Protected` switches between the `(auth)` stack and the app tabs.
- Forms validate with the shared zod schemas in `packages/core/src/auth.ts` (password min 8). Error text is translated
  (`auth:errors.*`, `auth:validation.*`). The reset form never reveals whether an email is registered; sign-up shows
  the same "check your email" screen for an already registered address.
- Not in this phase: age/terms consents, phone OTP, Google/Apple sign-in.
- Rate limits (Supabase defaults, `supabase/config.jsonc` `auth.rate_limit`): sign-in/sign-up 30 per 5 min per IP, token verifications 30 per 5 min,
  token refresh 150 per 5 min, `max_frequency` 1s between emails to the same address. The **emails per hour** limit (default 2) is raised to 1000 for local
  development and e2e only; production defaults apply on a hosted project.

### Checks

```bash
pnpm build && pnpm lint && pnpm typecheck && pnpm test
pnpm e2e            # Playwright against the local stack (see docs/ci.md)
pnpm format         # write
pnpm format:check   # verify
```

Copy `.env.example` to `.env.local` for local config; never commit `.env*` files.

Known limitation: Expo SDK 58 expects TypeScript ~6.0; the repo uses 5.9 (`expo install --check` warns).

## Adding translations

All UI strings live in `packages/i18n/src/locales/{vi,en}/<namespace>.ts` (namespaces: `common`, `auth`, `nav`, `errors`).
`vi` is the source of truth and default/fallback locale; `en` is typed against it, so a missing or extra key is a TS error.

1. Add the key to `locales/vi/<ns>.ts` and the same key to `locales/en/<ns>.ts` (no empty strings).
2. New namespace: add files in both locales, register it in `locales/*/index.ts` and `NAMESPACES` in `src/config.ts`.
3. Use it: web server components `const { t } = await getServerI18n(); t("common:appName")`; client components and mobile
   `const { t } = useTranslation("common"); t("appName")`. Never hard-code user-facing strings.
4. `pnpm test` runs the key-parity test (names any missing key) and the formatter tests.

Locale choice: web stores it in the `bsn_locale` cookie (no URL prefix; first visit uses `Accept-Language`), mobile in AsyncStorage
(first launch uses `expo-localization`). Anything other than `en*` resolves to `vi`. Formatters (`formatDate`, `formatDateTime`,
`formatRelative`, `formatNumber`, `formatCurrencyVND`) use `Intl` with timezone `Asia/Ho_Chi_Minh`.
`formatCurrencyVND(150000, "vi")` → `150.000 ₫`; `"en"` → `₫150,000` (en-US layout).
Signed-in users: the choice is also written to `profiles.locale` (`syncLocaleToProfile` calls the handler each app registers via
`registerProfileLocaleSync`), and the saved locale is applied on sign-in.
