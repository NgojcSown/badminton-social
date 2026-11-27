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
