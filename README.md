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
- Docker (not needed yet, used for local Postgres in later milestones)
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
