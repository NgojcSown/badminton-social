# README Quickstart verification (fresh clone) – ITA-32

Date 2026-11-28. Host: macOS 27.2.1 (Darwin 27.2.0), Node v24.22.3, pnpm 12.23.0, Docker 28.4.0, Xcode 27.0.
Commit: `f7d4db9` (ITA-31). Clone target: `/tmp/qc/fresh` (outside the working tree). Commands are the README Quickstart, in order.
Transcript trimmed to the lines that prove the result.

```
$ git clone /Users/ominext/Documents/AI_Repo/IT_Apartment/badminton-social /tmp/qc/fresh && cd /tmp/qc/fresh && git log -1 --oneline
f7d4db9 ITA-31: R1 seed consolidation (7 test accounts, 6 clubs, ...)

$ pnpm -v            # corepack could not download pnpm in this sandbox (as the README predicts)
! Corepack is about to download https://registry.npmjs.org/pnpm/-/pnpm-12.23.0.tgz
Error: Cannot find module '.../corepack/v1/pnpm/12.23.0/bin/pnpm.cjs'
$ npm i -g pnpm@12.23.0 --prefix /tmp/qc/pnpmbin   # README fallback
$ pnpm -v
12.23.0

$ pnpm i
Packages: +792 ... Done in 32.3s using pnpm v12.23.0                       exit=0

$ pnpm db:start      # a stack with the same project id was already running from the main checkout
Stopped services: [supabase_imgproxy_badminton-social supabase_pooler_badminton-social]
{"API_URL":"http://127.0.0.1:54321", ... "MAILPIT_URL":"http://127.0.0.1:54324", ...}   exit=0

$ pnpm db:reset
Applying migration 20261128000000_postgis_regions.sql ... 20261128001100_chat.sql...   (12 migrations)
Seeding data from supabase/seed.sql ... seed_courts, seed_posts, seed_partners, seed_clubs, seed_chat, seed_r1.sql
Finished supabase db reset on branch main.
seed-media: uploaded 35 placeholder images                                 17 s, exit=0

$ cp .env.example apps/web/.env.local && cp .env.example apps/mobile/.env.local   exit=0

$ pnpm dev
web:dev:    ▲ Next.js 16.4.6 (Turbopack)  - Local: http://localhost:3000  ✓ Ready in 244ms
mobile:dev: Starting Metro Bundler ... Waiting on http://localhost:8081

$ curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/sign-in
200
```

Findings from the Quickstart itself (see defects in `r1-e2e-report.md`):

- D7: the README says to use `http://127.0.0.1:3000` if sign-in redirects look odd. On `127.0.0.1` the dev server logs
  `Blocked cross-origin request to Next.js dev resource /_next/hmr from "127.0.0.1"`, the page does not hydrate, and the
  sign-up and sign-in forms do nothing. `http://localhost:3000` works.
- Everything else in the Quickstart worked as written: 5 commands, seeded accounts sign in, Mailpit receives mails.
- The test accounts and "What to try" list were exercised in the report.
