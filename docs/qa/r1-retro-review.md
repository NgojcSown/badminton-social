# R1 retroactive QC review (ITA-58)

Reviewer: QC. Date: 2026-11-28. Scope: ITA-6, 7, 8, 9, 10, 11, 23, 24, 25, 26, 27, 28, 29, 30, 31, each against its own acceptance criteria (AC).
Scope update from CTO (ITA-58 comment, board decision ITA-39): blockers were ITA-41..47, 52, 53 (all done before this run). ITA-48, 54, 55, 56, 57 are deferred. Criteria that depend on deferred work are marked **DEFERRED (ITA-39, task id)** and are not counted as failures.
No product code was changed. Evidence under `docs/qa/r1-e2e-evidence/retro/` (screenshots) and `/tmp/qc` outputs quoted below.

## Environment

| Item     | Value                                                                                                                                                                                 |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Repo     | `badminton-social` on `main`, HEAD `3191913` (ITA-34) at start                                                                                                                        |
| Web      | production build, `next start --hostname 127.0.0.1 --port 3200` (never 3100); Playwright Chromium 159                                                                                 |
| Mobile   | iPhone 17, iOS 26.2 Simulator, Expo Go 58.0.7, Metro on 8081 (restarted with `--clear`, see O-4); driven with AXe (taps by accessibility id, typing, swipes) and `simctl` screenshots |
| DB       | local Supabase, `pnpm db:reset` run before the checks (verify:db) and once more before the e2e                                                                                        |
| Accounts | README test accounts (`player1..5`, `admin`, `owner`, `seed1..30@test.local`, password `Password123!`)                                                                                |

## Summary

| Task   | Title                  | Verdict                                               |
| ------ | ---------------------- | ----------------------------------------------------- |
| ITA-6  | Monorepo scaffold      | PASS                                                  |
| ITA-7  | Supabase + DB base     | PASS                                                  |
| ITA-8  | i18n vi/en             | PASS                                                  |
| ITA-9  | Design tokens, shells  | **FAIL (minor, R-2)**                                 |
| ITA-10 | CI (phase-1 scope)     | PASS                                                  |
| ITA-11 | Auth                   | PASS (consents/OAuth out of scope per rev 3, see O-3) |
| ITA-23 | Player profile         | PASS                                                  |
| ITA-24 | Feed                   | PASS (report excerpt DEFERRED ITA-39)                 |
| ITA-25 | Courts                 | PASS (AC1 CSV importer DEFERRED ITA-54)               |
| ITA-26 | Find partners          | PASS                                                  |
| ITA-27 | Clubs / sessions       | PASS (note on AC1, O-5)                               |
| ITA-28 | Chat                   | PASS (purge, latency script DEFERRED ITA-55)          |
| ITA-29 | Courts map, reviews    | **FAIL (major, R-1)**                                 |
| ITA-30 | Platform               | PASS with deferred ACs; test defect R-3 (minor)       |
| ITA-31 | Seed, README, accounts | PASS                                                  |

Overall: **FAIL**. One major (R-1) and two minors (R-2, R-3). ITA-58 therefore goes to in_review, not done (ITA-51 rule 2).

## Gate runs (shared by several tasks)

| Command                                                                                                                                 | Result                                                                                                                                                                                                                                                                                                                                  |
| --------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm verify:db`                                                                                                                        | exit 0. Reset applied 14 migrations and 8 seed files, `seed-media: uploaded 35 placeholder images`; `supabase test db`: `Files=12, Tests=346 ... Result: PASS`; `DB types are up to date.`                                                                                                                                              |
| `pnpm verify`                                                                                                                           | exit 0. core 105 passed + 3 skipped (the skipped ones are `safety.integration.test.ts`), ui 18, i18n 12, web 43 passed                                                                                                                                                                                                                  |
| `pnpm lint:ci` (actionlint 1.7.7 on ci.yml)                                                                                             | exit 0, no findings                                                                                                                                                                                                                                                                                                                     |
| Fresh clone: `git clone` to `/tmp/qc/clean`, `pnpm install --frozen-lockfile && pnpm build && pnpm lint && pnpm typecheck && pnpm test` | `EXIT=0`; core 114 passed + 3 skipped, ui 18, i18n 12, web 43                                                                                                                                                                                                                                                                           |
| `E2E_PORT=3200 pnpm e2e` (27 specs, after `db:reset`, re-run on settled stack)                                                          | auth 8/8, clubs-sessions 2/2, courts 2/2, feed 3/3, profile 5/5, rankings, realtime-inbox, tournaments listing: pass. **Only failure: `court-discovery.e2e.ts:75` "a seeded review can be reported by another user" = R-1** (deterministic, 4 of 4 runs). The tournament write test (R2, ITA-33) is out of R1 scope and is not counted. |
| `node scripts/test-concurrent-likes.mjs`                                                                                                | `like_count=26 rows=26 expected=26`, `after unlike: like_count=0`, `OK: counts are correct under concurrent likes/unlikes`                                                                                                                                                                                                              |
| `pnpm db:bench:partners`                                                                                                                | `profiles seeded: 10038`, `WORST p95: 34.1 ms (target < 300)`                                                                                                                                                                                                                                                                           |

## Per-task results

Legend: PASS / FAIL / NOT RUN / DEFERRED.

### ITA-6 Monorepo scaffold

| AC  | Result | Evidence                                                                                                                                                                                                                  |
| --- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | PASS   | Clean clone run above, `EXIT=0` (install, build, lint, typecheck, test).                                                                                                                                                  |
| 2   | PASS   | The placeholder page was replaced (`apps/web/app/page.tsx` redirects to `/feed`); the web app serves on 127.0.0.1 and renders data and validation from `@bsn/core` (sign-in/sign-up zod schemas, feed, profile). See O-6. |
| 3   | PASS   | iOS Simulator renders screens fed by `@bsn/core` (feed, profile, chat, courts): `retro/ita9-vi-feed.png`, `retro/ita23-profile-vi.png`. Metro bundled `expo-router/entry.js (2007 modules)` with the shared packages.     |
| 4–6 | PASS   | Not changed by later work: `pnpm typecheck` and `lint` pass; `.env.local` not tracked (`git status` clean for env files).                                                                                                 |

### ITA-7 Local Supabase + DB baseline

| AC  | Result | Evidence                                                                                                                                                                          |
| --- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | PASS   | `pnpm db:reset` ran twice without errors (idempotent).                                                                                                                            |
| 2   | PASS   | `pnpm db:test`: `Tests=346 ... PASS`; `profiles.test.sql ........ ok`, `regions.test.sql ......... ok`.                                                                           |
| 3   | PASS   | Auth signup via `POST /auth/v1/signup` with `data.locale=en` produced exactly one profile (`count=1`, `locale=en`).                                                               |
| 4   | PASS   | `DB types are up to date.` (`db:types:check`).                                                                                                                                    |
| 5   | PASS   | `regions`: 30 rows for province 01 (Hà Nội), 22 for 79 (TP.HCM) with vi/en names.                                                                                                 |
| 6   | PASS   | RLS enabled on every public table (`select ... from pg_tables where not rowsecurity` returns no rows). The `consents` table no longer exists (removed by the rev 3 rescope, O-3). |

### ITA-8 i18n vi/en

| AC  | Result | Evidence                                                                                                                                                                                                                                                                                                                                                                                        |
| --- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | PASS   | Web: `auth.e2e.ts` "signing in applies profiles.locale, switching language updates it" passes. Mobile (Expo Go): tapped `language-en` on the sign-in screen, UI switched at once (`retro/ita8-signin-vi.png` → `retro/ita8-signin-en.png`); killed and relaunched Expo Go, still English (`retro/ita8-after-restart.png`). Also switched in Profile (`retro/ita8-profile-en.png`). D6 is fixed. |
| 2–6 | PASS   | `pnpm test`: i18n 12 tests (key parity, formatters). Build/lint/typecheck green.                                                                                                                                                                                                                                                                                                                |

### ITA-9 Design tokens + app shells

| AC  | Result   | Evidence                                                                                                                                                                                                                                                                                                                    |
| --- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **FAIL** | Playwright at 375 and 1280 px, vi and en, routes feed/partners/clubs/courts/messages/profile: all `scrollWidth == viewport` except **`/profile` at 375 px: `scrollWidth=438 overflow=true`** (R-2). 1280 px all fine. Screenshots `retro/ita9-web-375.png`, `retro/ita9-web-1280.png`, `retro/r2-profile-375-overflow.png`. |
| 2   | PASS     | Mobile tabs (now 6: Feed, Find, Clubs, Tournaments, Courts, Messages) navigate and render on the simulator: `retro/ita9-vi-{feed,find,clubs,tournaments,courts,messages}.png`.                                                                                                                                              |
| 3   | NOT RUN  | Token-change demo not re-run; unchanged since the original review. Low risk.                                                                                                                                                                                                                                                |
| 4   | PASS     | ui 18 tests (Button states, TextInput error) and web component tests pass.                                                                                                                                                                                                                                                  |
| 5   | PASS     | Both languages on mobile tabs: vi headings above, English headings `Feed, Find partners, Clubs, Tournaments, Courts, Messages` (`retro/ita9-en-*.png`).                                                                                                                                                                     |
| 6   | PASS     | `pnpm verify` exit 0.                                                                                                                                                                                                                                                                                                       |

### ITA-10 CI (phase-1 scope: local gates only)

| AC                          | Result   | Evidence                                         |
| --------------------------- | -------- | ------------------------------------------------ |
| `pnpm verify`               | PASS     | exit 0 (above).                                  |
| `pnpm verify:db`            | PASS     | exit 0, 346 pgTAP tests (above).                 |
| `pnpm lint:ci` (actionlint) | PASS     | exit 0, no findings.                             |
| Run on a real remote        | DEFERRED | CTO scope decision: no remote exists in phase 1. |

### ITA-11 Auth

| AC  | Result                  | Evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| --- | ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | PASS                    | Web: `auth.e2e.ts` "sign-up with email confirmation lands on the feed with the chosen locale" passes (mail read from the local inbox). Mobile: signed up in Expo Go (`retro/ita11-signup-filled.png`, `retro/ita11-check-email.png`); the mail link is a plain http bridge link (`http://127.0.0.1:3000/auth/mobile?token_hash=...&redirect=exp%3a%2f%2f...`, D3 fixed, no `#ZgotmplZ`); the bridge page on 3200 returned `meta refresh url=exp://127.0.0.1:8081/--/auth/confirm?...`; opening the deep link signed the new user in and showed onboarding "Hoàn tất hồ sơ của bạn" (D1 fixed, no blank screen) (`retro/ita11-after-confirm.png`). `profiles` row exists with display name `QC Retro`. The 3 `consents` rows part: out of scope (O-3). |
| 2   | PASS                    | Sign-up validation in the UI language (`auth.e2e.ts` "sign-up validates input", passes). Consent checkboxes: removed from scope (O-3).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| 3   | PASS                    | Web e2e: wrong password shows translated error (vi/en); forgot password → reset mail → new password works (both pass). Mobile reset: ITA-44 evidence `docs/qa/evidence/r1-fixes/d3-reset-screen.png`, `d3-recovery-mail.html` (not re-run today).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| 4   | PASS                    | `auth.e2e.ts` "protected route redirects to sign-in and returns after sign-in; sign-out works" passes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| 5   | PASS                    | Mobile: sign-in as player1 (`retro/ita11-signedin.png`, Vietnamese applied from `profiles.locale`), killed and relaunched Expo Go, still signed in (`retro/ita11-relaunch-still-signedin.png`), sign-out returns to the sign-in screen (`retro/ita11-signed-out.png`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| 6   | DEFERRED / out of scope | Google/Apple OAuth removed by rev 3 (O-3); `grep signInWithOAuth` finds nothing.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| 7   | PASS                    | `pnpm e2e` auth spec 8/8.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| 8   | PASS                    | `pnpm verify` and `verify:db` exit 0; `grep -rl service_role apps/web/.next/static` returns nothing.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |

### ITA-23 Player profile

| AC  | Result | Evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| --- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | PASS   | Web: `profile.e2e.ts` "new user is sent to onboarding, must give level + district" passes. Mobile: new user `QC Retro` landed on onboarding; saving without level and district showed "Vui lòng điền trường này." twice and wrote nothing (`retro/ita23-onboarding-required.png`); after choosing level 3 + Ba Đình and saving, DB shows `skill_level=3, district_code=001, province_code=01`, user reached the feed (`retro/ita23-onboarding-done.png`). |
| 2   | PASS   | Web `profile.e2e.ts` "avatar: wrong type and >5 MB are rejected, a large image is resized to <= 512px" passes. Mobile HEIC path covered by ITA-45 unit test (`docs/qa/evidence/r1-fixes/d5-unit-test.txt`); the mobile avatar pick was not repeated today.                                                                                                                                                                                                |
| 3   | PASS   | `player_profile.test.sql .. ok`, `partners.test.sql`: "search_partners exposes no coordinate columns".                                                                                                                                                                                                                                                                                                                                                    |
| 4   | PASS   | Web e2e "hidden district and members-only visibility are enforced; follow/unfollow works" and "blocked users cannot view each other's profiles" pass.                                                                                                                                                                                                                                                                                                     |
| 5   | PASS   | Mobile edit and privacy: player1 changed level to 4, style to singles, visibility to members-only, saved: DB `skill_level=4, play_style=singles, visibility=members` (`retro/ita23-profile-saved.png`). vi/en strings verified in both languages.                                                                                                                                                                                                         |

### ITA-24 Feed

| AC  | Result   | Evidence                                                                                                                                                                                                       |
| --- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | PASS     | `feed.e2e.ts` "post with image reaches followers and same-province Near me, not other provinces" passes.                                                                                                       |
| 2   | PASS     | `feed.test.sql ............ ok`; concurrent-likes script: `like_count=26 rows=26`, OK. e2e "like is idempotent per user, comments take one level of replies" passes.                                           |
| 3   | PASS     | e2e "reports reach the admin" and pgTAP (feed/safety) pass.                                                                                                                                                    |
| 4   | PASS     | Unit tests (`content-filter.test.ts`, TS/SQL parity) pass in `pnpm test`; e2e "keyword filter: hint while typing (accent-less too)" passes.                                                                    |
| 5   | PASS     | pgTAP RLS (author-only edit/delete, deleted posts vanish, blocked users).                                                                                                                                      |
| 6   | PASS     | 1,004 posts seeded. `explain analyze select * from feed_posts('following')` as player1: **Execution Time: 7.376 ms**; `'near'`: **2.340 ms**. Mobile feed renders in the simulator (`retro/ita9-vi-feed.png`). |
| —   | DEFERRED | Report excerpt: deferred by board decision (ITA-39).                                                                                                                                                           |

### ITA-25 Courts

| AC  | Result   | Evidence                                                                                                                                              |
| --- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | DEFERRED | CSV importer (100-row import, dry-run, line-numbered errors): deferred by board decision (ITA-39), task ITA-54. No importer code exists yet.          |
| 2   | PASS     | `courts.test.sql .......... ok`; `courts.e2e.ts` "public list shows only published sample courts; a plain user cannot use the admin editor" passes.   |
| 3   | PASS     | `courts.e2e.ts` "admin creates a draft court, is warned about a duplicate, then publishes it" passes.                                                 |
| 4   | PASS     | Seed after reset: 35 courts in Hà Nội and 35 in TP.HCM, `is_sample = true` on the seed courts (68 sample rows, the other 2 were created by e2e runs). |

### ITA-26 Find partners

| AC  | Result | Evidence                                                                                                                                                                                                                            |
| --- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | PASS   | `partners.test.sql ........ ok` (distance order, blocked/hidden users excluded); mobile Find tab renders (`retro/ita9-vi-find.png`).                                                                                                |
| 2   | PASS   | pgTAP: "search_partners exposes no coordinate columns", "the stored point is snapped to 0.01 degrees".                                                                                                                              |
| 3   | PASS   | pgTAP "invites: state machine" and "rate limit: 20 per rolling day" sections.                                                                                                                                                       |
| 4   | PASS   | `pnpm db:bench:partners`: 10,038 profiles, worst scenario `p95=34.1 ms` (target < 300). `safety.test.sql .......... ok` (clean, ITA-52 done). Note: the bench leaves ~10k extra profiles in the local DB until the next `db:reset`. |

### ITA-27 Clubs, sessions, results

| AC  | Result | Evidence                                                                                                                                                                                               |
| --- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | PASS   | `clubs_sessions.test.sql .. ok`: capacity trigger rejects an overbooking write (also as table owner). See O-5: there is no test with truly concurrent joins.                                           |
| 2   | PASS   | pgTAP `session_cost_per_person(100000, 6) = 17000` ("16,667 rounds up to 17,000"); deterministic rounding.                                                                                             |
| 3   | PASS   | pgTAP: members-only session hidden from non-members (`play_sessions`, `session_participants`, `list_sessions`), non-members cannot join.                                                               |
| 4   | PASS   | pgTAP match confirmation cases in the same file; mobile confirm flow in ITA-32 evidence.                                                                                                               |
| 5   | PASS   | `clubs-sessions.e2e.ts` against the production build on 3200: "M4 demo: find people, create a session, someone joins it" and "club: create, request to join, admin approves" both pass (ITA-53 fixed). |

### ITA-28 Chat

| AC  | Result                                | Evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| --- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | PASS (latency script DEFERRED ITA-55) | Mobile: sent "QC retro mobile hello" from the simulator (D4 fixed): row in `messages` at 09:59:15 (`retro/ita28-mobile-sent.png`). Other direction: as player2 called `send_message`; the message was on the open mobile thread 1 s later (`retro/ita28-mobile-received-1s.png`, 2 matching elements in the accessibility tree). Order preserved. The scripted latency measurement and offline-reconnect delivery are not run (ITA-55 deferred). Web↔mobile was tested with the web side as an API client, not a browser. |
| 2   | PASS                                  | `chat.test.sql ............ ok` (12 assertions: members-only conversation and media access).                                                                                                                                                                                                                                                                                                                                                                                                                              |
| 3   | PASS                                  | `chat.test.sql` block cases; chat screen shows block toggle (`block-toggle`) and report (`report-conversation`).                                                                                                                                                                                                                                                                                                                                                                                                          |
| 4   | PASS                                  | Unread totals: mobile inbox shows per-thread unread counts (`conversation-unread`), cleared on open; ITA-59 evidence shows `68 -> 0` for notifications.                                                                                                                                                                                                                                                                                                                                                                   |
| —   | DEFERRED                              | Purge worker test and retention: deferred by board decision (ITA-39), task ITA-55.                                                                                                                                                                                                                                                                                                                                                                                                                                        |

### ITA-29 Court map, page, reviews, submissions

| AC  | Result   | Evidence                                                                                                                                                                                                                                                                                                                                                 |
| --- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | PASS     | Web `court-discovery.e2e.ts` "map shows seeded courts as markers with no API key, and filters narrow the list" passes. Mobile: courts list (69 courts), map view with HN and HCM markers (`retro/ita29-map.png`), accent-less search "Song Hong" finds "Cầu Lông Sông Hồng ..." (`retro/ita29-court-page.png`).                                          |
| 2   | PASS     | `court_reviews.test.sql ... ok`; e2e "one review per user, editable" passes; average updates ("Chưa có đánh giá" after delete).                                                                                                                                                                                                                          |
| 3   | PASS     | Court page on mobile has `call-button` ("Gọi điện") and `zalo-button` ("Nhắn Zalo"); web e2e checks the `tel:`/Zalo links.                                                                                                                                                                                                                               |
| 4   | PASS     | e2e "suggest a court: admin-only queue, approval creates a draft court" passes.                                                                                                                                                                                                                                                                          |
| —   | **FAIL** | "Report review" (in scope bullet): **R-1**. Web e2e `court-discovery.e2e.ts:75` expects "Đã gửi báo cáo", gets "Không gửi được báo cáo." On mobile, tapping Báo cáo on a review shows the same error (`retro/ita29-report-review-result.png`); Kong log: `POST /rest/v1/reports 400`; `select count(*) from reports where target_type='review'` stays 0. |

### ITA-30 Platform

| AC  | Result                      | Evidence                                                                                                                                                                                                                                                                           |
| --- | --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | PARTIAL / DEFERRED          | In-app inbox: `realtime-inbox.e2e.ts` passes (D2 fixed); mobile notifications screen works (ITA-59 evidence). The < 2 s measurement is deferred (ITA-56). Push is out of phase-1 scope.                                                                                            |
| 2   | PASS                        | `safety.test.sql .......... ok` (moderator/admin only, logged in `admin_actions`).                                                                                                                                                                                                 |
| 3   | PASS (prior evidence) / R-3 | Account deletion passed on web and mobile in ITA-32 (`docs/qa/r1-e2e-report.md` row 8f). The scripted integration test is unskipped only with `SUPABASE_INTEGRATION=1`: run today, **2 of 3 pass, the deletion test fails in its own setup** (R-3, test fixture, deferred ITA-56). |
| 4   | NOT APPLICABLE              | No telemetry module exists; `docs/safety.md` states "Local only: no push, no Sentry/PostHog" (rev 3 rescope, O-3).                                                                                                                                                                 |

### ITA-31 Seed, README Quickstart, test accounts

| AC  | Result | Evidence                                                                                                                                                                                                            |
| --- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | PASS   | Clean clone ran the install/build/lint/typecheck/test chain (above); the Quickstart transcript from ITA-32 (`docs/qa/r1-e2e-quickstart-transcript.md`) was not repeated. README now names ports 3100/3200 (ITA-47). |
| 2   | PASS   | Every README account signs in through the Auth API: `player1..5`, `admin`, `owner`, `seed1`, `seed30` all `HTTP 200`; player1 sees feed, chats (3), partners, clubs, courts map on mobile and web.                  |
| 3   | PASS   | `admin@test.local` signs in; open report queue non-empty (7 open reports after test runs; 5 on a fresh reset per README).                                                                                           |
| 4   | PASS   | After reset + tests: 7 clubs, 14 sessions, 1,004 posts, 4 conversations, 7 invites, 212 notifications, 2 blocks, 35+35 courts. `seed_accounts.test.sql ... ok`.                                                     |
| 5   | PASS   | `pnpm verify` and `pnpm verify:db` exit 0.                                                                                                                                                                          |

## Defects

### R-1 (major) Reporting a court review always fails (reports.target_type check dropped `review`)

- Affects: ITA-29 (and the ITA-28 migration that caused it).
- Repro: `pnpm db:reset`; sign in as `player1@test.local` on web, open `/courts`, open any court that has other users' reviews, press "Báo cáo" on a review. Same on mobile: Courts tab → search "Song Hong" → open first court → tap "Báo cáo" on a review.
- Expected: "Đã gửi báo cáo" and a `reports` row with `target_type='review'` for the moderation queue.
- Actual: "Không gửi được báo cáo."; Kong log `POST /rest/v1/reports ... 400`; no row inserted.
- Root cause: `supabase/migrations/20261128001100_chat.sql:73-75` drops `reports_target_type_check` and recreates it as `('user','post','comment','message','conversation')`, removing `'review'` that `20261128000600_court_reviews_submissions.sql:5-8` had added. Check on the DB: `('user','post','comment','message','conversation')` (psql `pg_get_constraintdef`).
- Proposed fix task (CTO to create): new migration that recreates the constraint with all six values (`user, post, comment, message, review, conversation`); add a pgTAP assertion in `court_reviews.test.sql` that inserting a `review` report succeeds and appears in the admin queue; re-run `court-discovery.e2e.ts` and the mobile flow above. Also check that admin queue `/admin/reports` renders a `review` target.
- Evidence: `retro/ita29-report-review-result.png`, e2e output (`court-discovery.e2e.ts:75`, 4/4 runs).

### R-2 (minor) `/profile` overflows horizontally at 375 px

- Affects: ITA-9 AC1 (also ITA-23 web).
- Repro: sign in on web, viewport 375×800, open `/profile`: `document.documentElement.scrollWidth = 438`.
- Cause: the avatar file input (`data-testid=avatar-input`, in a `flex flex-col` label) keeps its intrinsic width, right edge at 438 px.
- Proposed fix: constrain the input (`w-full min-w-0 max-w-full`), re-check at 375 px.
- Evidence: `retro/r2-profile-375-overflow.png`.

### R-3 (minor, test) `safety.integration.test.ts` account-deletion test fails in its setup

- Affects: ITA-30 AC3 test coverage (deferred ITA-56, recorded so it is not lost).
- Repro: `SUPABASE_INTEGRATION=1 pnpm --filter @bsn/core test -- safety.integration`.
- Actual: `AssertionError: expected StorageApiError: mime type application/octet-stream is not supported ... to be null` at `safety.integration.test.ts:93` (uploads `avatar.txt` with no content type to the `avatars` bucket which only allows images). 116 of 117 pass.
- Proposed fix: upload a tiny PNG/JPEG with `contentType: "image/png"`; also keep the test unskipped in `verify` once the stack is a precondition (ITA-56).

## Observations (not defects)

- **O-1 Expo Go crash while typing in the sign-up password field.** With iOS "Use Strong Password?" sheet open, AXe keystrokes crashed Expo Go twice (SIGSEGV in `Scheduler::uiManagerDidDispatchCommand`, reports `Expo Go-2026-11-28-165355.ips`, `-165440.ips`). Dismissing the sheet first and then typing works (all later sign-up steps passed). Looks like a simulator input / RN iOS 26 interaction, not reproduced with a human tapping the sheet. Worth a manual check by the owner on a real device.
- **O-2 E2E noise right after `db:reset`.** The first specs fail with "Không có kết nối mạng." while Supabase services restart. Run e2e a few seconds after `db:reset` finishes. Not a product defect.
- **O-3 Scope drift in task text.** ITA-7 (consents), ITA-11 (consents, Google/Apple OAuth) and ITA-30 (push, telemetry adapters) still list items that plan rev 3 (`docs/qa/m1-test-plan.md`, `docs/safety.md`) removed. I treated them as out of scope; CTO should record this on those tasks.
- **O-4 Metro file map went stale** when another agent's commit added `packages/core/src/glicko2.ts` while Metro was running ("Unable to resolve module ./glicko2"); `expo start --clear` fixed it. Dev-environment only.
- **O-5 ITA-27 AC1** is covered by a DB capacity trigger test, not by a concurrent-join test (there is one for likes only).
- **O-6 ITA-6 AC2/AC3** were written for placeholder pages that no longer exist; the shared-package rendering is verified on the real screens.
- **O-7** The iOS 26 glass header leaves a blurred ghost of the first heading on the sign-in/sign-up screens (`retro/ita8-signin-en.png`). Cosmetic.

## ITA-12 doc fixes (done in this commit)

- `docs/qa/regression-checklist.md` §3: production build check now `pnpm --filter web exec next start -p 3200`, with "Never use port 3100 (it is Paperclip's)".
- `docs/qa/evidence-template.md` Rules: added rule 6 (ITA-51 rule 2): a review or e2e task with a FAIL verdict, or with any open blocker/major, never ends in done; it moves to in_review (or blocked) with the defect ids and CTO creates the fix tasks.

## Cleanup

The local DB was reset to the seed after the mobile and web write tests, the temporary Playwright scripts were removed, and the `next start` on port 3200 was stopped. Metro on 8081 was restarted by this run (`expo start --clear --host lan`) and is left running.
