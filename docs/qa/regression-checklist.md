# Regression / smoke checklist (reuse for every task after M1)

Used also by the end-to-end QC tasks ITA-32 (R1), ITA-35 (R2) and ITA-38 (final, all 8 features), together with `evidence-template.md`.

Run on a clean clone of the commit under review. Record each line as PASS / FAIL / NOT RUN (+ reason) in the
review comment (`evidence-template.md`). Skip a section only if the task cannot affect it, and say so.

Setup: Node 24 (`.nvmrc`), pnpm at the version in `packageManager` (corepack download fails here; use
`npx pnpm@<version>` or `npm i -g pnpm@<version>`), Docker engine healthy. See `environment.md`.

## 1. Install and static checks

- [ ] `git status --short` is clean; `git log -1 --oneline` recorded (commit under review).
- [ ] `git clean -fdx && pnpm install --frozen-lockfile` → exit 0, lockfile unchanged.
- [ ] `pnpm verify` → exit 0 (format:check, lint, typecheck, test, build). Note whether turbo cache hit.
- [ ] No secrets: `git ls-files | grep -E '(^|/)\.env($|\.)'` shows only `.env.example`.
- [ ] No product-scope creep: `git show --stat HEAD` only touches files the task describes.

## 2. Database (needed if the task touches `supabase/`, `packages/core/src/db`, or auth)

- [ ] `docker info` exit 0.
- [ ] `pnpm db:start` → healthy; `pnpm exec supabase status` recorded.
- [ ] `pnpm verify:db` → exit 0 (reset, pgTAP, types not stale). Paste the pgTAP summary line.
- [ ] New table/policy in the task? Each has allowed + denied pgTAP cases, RLS enabled (`select relname from pg_class where relrowsecurity` includes it).

## 3. Web

- [ ] `pnpm --filter web dev` boots; `curl -sI http://localhost:3000` → 200.
- [ ] Fresh browser profile, vi browser language: UI in Vietnamese, `<html lang="vi">`.
- [ ] Switch to English: UI English without reload; persists after reload.
- [ ] No raw i18n keys visible (e.g. `nav.feed`) in either locale on touched screens.
- [ ] Browser console: no errors/hydration warnings on touched pages.
- [ ] Layout at 375px and 1280px: no horizontal scroll.
- [ ] Production build starts: `pnpm --filter web build && pnpm --filter web exec next start -p 3200` → 200 on `/`. Always use port 3200. Never use port 3100 (it is Paperclip's).

## 4. Mobile

- [ ] `pnpm --filter mobile start` → Metro starts without errors.
- [ ] iOS Simulator (iPhone 17 present): app opens, home screen renders, no red box / yellow-box errors on touched screens.
- [ ] vi default, switch to en, kill + relaunch → choice persisted.
- [ ] **Mobile smoke: open every screen on the simulator (mandatory for every release/final QC; a final QC cannot be PASS without it, added after the ITA-126 bell crash).** Run Metro from the checkout under test on its own port (`npx expo start --port 8090`), open it in Expo Go on an iPhone simulator (`xcrun simctl openurl <udid> exp://127.0.0.1:8090`; use a simulator no other task is driving), watch the Metro log for `ERROR` and red screens, and record one row per screen in the task's smoke report (see `smoke-sweep-2026-11-28.md` for the format), in vi and en: every tab (feed, find, clubs, courts, messages); header bell (open it and tap a row of each type) and avatar/More menu; More → profile, rankings, tournaments, my bookings; every pushed screen (post comments, player profile, club, session, court + booking hold/pay, tournament, chat, notifications, profile/settings, bookings); every button that opens a sheet, menu or alert (report, chat menu, delete account, province picker, language switch); sign out, sign-in, sign-up, forgot password. A screen that was not opened is recorded NOT RUN with a reason, and the verdict is not PASS while any is open. Tip: `axe describe-ui --udid <udid>` lists the testIDs to tap.
- [ ] Android emulator: same (NOT RUN if unavailable; see `environment.md`).

## 5. Auth (needed once ITA-11 has landed; always for auth/RLS/profile changes)

- [ ] Seeded test accounts (README table) sign in right after `pnpm db:reset`.
- [ ] Sign up → confirmation email in local Supabase mail inbox → confirm → signed in; profile row exists.
- [ ] Sign out → redirected; protected route redirects to sign-in; sign back in → return to original route.
- [ ] Wrong password → translated error (vi + en).
- [ ] Mobile: sign in, kill + relaunch → still signed in; sign out works.
- [ ] `pnpm e2e` → pass (once it exists).

## 6. Security quick scan

- [ ] `grep -RIn service_role apps packages/*/src` → none; built output has no service-role key.
- [ ] New env vars documented in `.env.example` with no real values.
- [ ] No new paid/external service, account, or deployment introduced (board constraint).

## 7. Fresh-clone Quickstart (run at every release QC task: ITA-32, ITA-35, ITA-38; optional per task)

- [ ] `git clone` to an empty directory (not the working tree); follow the README Quickstart verbatim (`pnpm i`, `pnpm db:start`, `pnpm db:reset`, `pnpm dev`).
- [ ] App runs with seed data (courts, clubs, sessions, etc. for released features) and every documented test account signs in.
- [ ] Any step you had to improvise = defect against the README.
- [ ] Mobile via Expo Go on the same Wi-Fi (LAN IP) works as documented, or NOT RUN with reason (needs physical device).
- [ ] Mail inbox (confirmation/reset) reachable at the documented URL.

## 8. Wrap-up

- [ ] Task-specific cases from the test plan (`m1-test-plan.md` or the task's own plan) all recorded.
- [ ] Stop services you started: `pnpm db:stop`, kill dev servers, `git checkout -- . && git clean -fd` in scratch copies.
- [ ] Post comment using `evidence-template.md`; verdict PASS or FAIL with numbered defects.
