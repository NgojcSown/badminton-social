# CI

One command proves the repo is healthy, locally and in CI.

## What runs

| Command          | Steps                                                                                                 |
| ---------------- | ----------------------------------------------------------------------------------------------------- |
| `pnpm verify`    | `format:check` → `lint` → `typecheck` → `test` → `build` (Turborepo-cached; mobile is typecheck-only) |
| `pnpm verify:db` | `db:reset` (`supabase db reset`) → `db:test` (pgTAP) → `db:types:check` (generated types not stale)   |
| `pnpm lint:ci`   | `actionlint` (Docker image `rhysd/actionlint`) on `.github/workflows/*.yml`; needs Docker, no account |

`verify:db` needs the local stack running (`pnpm db:start`, Docker required).
Mobile has no build step: `expo export` needs no accounts but is slow, so its `typecheck` stands in for it.

A second `pnpm verify` is served from the Turborepo cache (`FULL TURBO`).

## End-to-end tests (Playwright)

`pnpm e2e` runs the web flows (sign-up + email confirmation through the Mailpit API, wrong password in vi and en, protected
routes and redirect back, sign-out, forgot/reset password, seeded test accounts, locale sync) in Chromium.

Prerequisites: `pnpm db:start` and `pnpm db:reset` (seeded accounts), `apps/web/.env.local` with the Supabase URL and anon key
(see `.env.example`), and once `pnpm --filter web exec playwright install chromium`.
`playwright.config.ts` builds and starts the web app itself (`pnpm build && pnpm start`) unless it is already running on port 3000.
The suite is not part of `pnpm verify` (it needs the Supabase stack and a browser); run it before merging auth changes.

## Pre-push hook

`simple-git-hooks` installs `.git/hooks/pre-push` on `pnpm install` (via `prepare`). It runs `pnpm verify`.
Skip in an emergency: `SKIP_VERIFY=1 git push`.

## GitHub Actions

`.github/workflows/ci.yml` runs on push to `main` and on pull requests, no secrets:

- `verify`: Node from `.nvmrc`, pnpm cache, `pnpm install --frozen-lockfile`, `pnpm verify`.
- `db`: `pnpm db:start` on the ubuntu runner, `pnpm verify:db`, then `pnpm db:stop`.

The workflow has not run on GitHub yet; the repo has no remote. Its commands were proven locally.

### Activating

1. Create the GitHub repo and `git remote add origin <url>`; `git push -u origin main`.
2. Actions are enabled by default; the first push triggers CI.
3. Optionally mark `verify` and `db` as required checks in branch protection.
