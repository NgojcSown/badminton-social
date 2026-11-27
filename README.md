# Badminton Social Network

A social network only for badminton players, available on **web and mobile**.

This repository is the primary workspace of the Paperclip project "Badminton Social Network"
in the IT Apartment organization. The agents (CEO, CTO, Engineer, QC, QA) work here.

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
pnpm db:reset    # drop DB, apply supabase/migrations/*, load supabase/seed.sql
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

### Checks

```bash
pnpm build && pnpm lint && pnpm typecheck && pnpm test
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
Syncing the choice to `profiles.locale` is a TODO for M1-06 (`syncLocaleToProfile` in `@bsn/i18n`).
