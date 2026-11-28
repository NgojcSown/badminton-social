# R1 end-to-end QC report – ITA-32

**Verdict (after re-run 2, ITA-49, 2026-11-28): PASS (conditional on CTO approval)** — D1–D7 fixed and R-1 fixed (see section 0.6). Earlier re-run verdict was FAIL because of R-1. See section 0. Original ITA-32 verdict was FAIL (D1–D11); no product code was changed by QC.
**Commit tested:** `f7d4db9` (ITA-31), fresh clone, README Quickstart only (`docs/qa/r1-e2e-quickstart-transcript.md`)
**Date:** 2026-11-28
**Test plan:** `docs/qa/m1-test-plan.md`, `docs/qa/regression-checklist.md`, evidence template `docs/qa/evidence-template.md`

## 0. Re-run (2026-11-28, ITA-49, tested on main from `d4e290e`; `c8ba79d` landed during the run and only touches the avatar input CSS)

Scope per CTO/board: owner flows on web and mobile (vi/en). D8–D11 are deferred minors (ITA-39). Environment: clean `pnpm install --frozen-lockfile`, `pnpm db:reset` (DB reset again before the last web script), `pnpm dev` (web `localhost:3000`, Metro 8081), production build `next build` + `next start` on **3200** (never 3100). Web: Playwright Chrome 158 with the R1 scripts (`docs/qa/r1-e2e-scripts/web/`, new `reset.mjs`, `d7.mjs`). Mobile: iPhone 17, iOS 26.2, Expo Go, driven with AXe (taps by accessibility id). Evidence: `docs/qa/evidence/r1-rerun/` (`web/`, `mobile/`, `e2e-prod-3200.txt`).

### 0.1 Defects

| #   | Verdict now                            | Evidence                                                                                                                                                                                                          |
| --- | -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | **Fixed**                              | Mobile: un-onboarded user reaches onboarding, saves, lands on feed (ITA-58 `r1-e2e-evidence/retro/ita23-onboarding-*.png`, same code; no code change to mobile auth since)                                        |
| D2  | **Fixed**                              | Prod build on 3200: `realtime-inbox.e2e.ts` passes; dev: `/messages` inbox + `/notifications` render (`web/f6-*-inbox*`, F8-notifications vi/en PASS)                                                             |
| D3  | **Fixed**                              | Mail link is an http bridge link, no `#ZgotmplZ`; deep link opened in Expo Go signs in (ITA-58 `retro/ita11-*`; today I signed in the simulator via a generated token through `/auth/confirm`, vi locale applied) |
| D4  | **Fixed**                              | Mobile chat image message sent from the simulator, row in `messages` with `.jpg` path (`mobile/6d-after-pick.png`); text send: see 0.4                                                                            |
| D5  | **Fixed**                              | Photo picked from the simulator library (not hand-made PNG) uploaded as JPEG: chat image and profile avatar (`mobile/2c-avatar.png`, `profiles.avatar_path = .../1795861759551.jpg`); ITA-45 unit test            |
| D6  | **Fixed**                              | Tap `language-vi` / `language-en` on sign-in and in Profile: UI switches immediately, 0 `AsyncStorageError` in Metro (`mobile/d6-vi.png`, `d6-en.png`, `d6-profile-en.png`)                                       |
| D7  | **Fixed**                              | `http://127.0.0.1:3000` sign-in -> feed -> `/messages` list renders (`web/d7-127-messages.png`)                                                                                                                   |
| D8  | Fixed (deferred item, verified)        | Mobile "Mark all as read": 64 unread -> 0 in DB (`mobile/8c-before.png`, `8c-after.png`)                                                                                                                          |
| D9  | Still open (minor, deferred ITA-48/59) | not re-checked in detail; ITA-59 simulator evidence shows back label "Home"                                                                                                                                       |
| D10 | **Fixed**                              | `clubs-sessions.e2e.ts` 2/2 pass on the production build                                                                                                                                                          |
| D11 | Still open (minor, deferred)           | README wording unchanged                                                                                                                                                                                          |

### 0.2 Row-by-row (rows that were FAIL / NOT RUN / not run, plus smoke)

| Row                                     | Web vi        | Web en        | Mobile                                                    | Evidence                                                                                                           |
| --------------------------------------- | ------------- | ------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| 1a sign-up + confirm                    | PASS          | PASS          | PASS (ITA-58, same code, typed in app)                    | `web/f1-*`; `retro/ita11-*`                                                                                        |
| 1b/1d sign-in, seeded                   | PASS          | PASS          | PASS (token deep link)                                    | `web/f1-*-player1-feed`                                                                                            |
| 1c reset password                       | PASS          | PASS          | PASS (ITA-44 evidence `r1-fixes/d3-*`, not retyped today) | `web/f1c-*`. NOTE: `f1.mjs` F1-reset step is a script race (reads mail before it arrives), `reset.mjs` replaces it |
| 2a onboarding                           | PASS          | PASS          | PASS (ITA-58)                                             | `web/f1-*-onboarding`                                                                                              |
| 2b edit profile / 2d follow             | PASS          | PASS          | PASS (ITA-58 `ita23-profile-saved`)                       | `web/f23.json`                                                                                                     |
| 2c avatar                               | PASS          | PASS          | **PASS**                                                  | `mobile/2c-avatar.png`                                                                                             |
| 3a post with image                      | PASS          | PASS          | PASS (ITA-43 `r1-fixes/d4-post-photo.png`)                | `web/f23.json`                                                                                                     |
| 3b/3c/3d like, comment, report          | PASS          | PASS          | not run today (typing, see 0.4)                           | web `f3-*`                                                                                                         |
| 4 filters, invite, accept               | PASS          | PASS          | PASS (ITA-32)                                             | `web/f4.json`                                                                                                      |
| 5a–5e clubs, sessions, waitlist, result | PASS          | PASS          | not run (mobile has no create screens, O1)                | `web/f5-*.json` (vi needed clean DB, see note)                                                                     |
| 6a inbox                                | PASS          | PASS          | PASS                                                      | `web/f6-*`, `mobile/`                                                                                              |
| 6b realtime                             | PASS (803 ms) | PASS (809 ms) | live push to mobile PASS (ITA-58 1 s)                     | `web/f6.json`                                                                                                      |
| 6c send text from mobile                | –             | –             | PASS (ITA-58, same code); not retyped today               | 0.4                                                                                                                |
| 6d image message                        | PASS          | PASS          | **PASS**                                                  | `mobile/6d-after-pick.png`                                                                                         |
| 6e block                                | PASS          | PASS          | **PASS** (toggle Block -> Unblock -> Block)               | `mobile/6e-block.png`                                                                                              |
| 6f report conversation                  | PASS          | PASS          | **PASS** (`reports` row `conversation` at 10:28:11)       | `mobile/6f-report.png`                                                                                             |
| 7a–7c courts, map, review               | PASS          | PASS          | PASS (ITA-58)                                             | `web/f7.json`                                                                                                      |
| **7d report a review**                  | **FAIL**      | **FAIL**      | **FAIL** (ITA-58)                                         | **R-1**, `e2e-prod-3200.txt` `court-discovery.e2e.ts:75`                                                           |
| 8a–8c notifications, mark all read      | PASS          | PASS          | **PASS** (64 -> 0)                                        | `web/f8-*.json`, `mobile/8c-*`                                                                                     |
| 8d–8f admin hide/ban, delete account    | PASS          | PASS          | PASS (ITA-32)                                             | `web/f8-*.json`                                                                                                    |
| Language switch                         | PASS          | PASS          | **PASS**                                                  | `mobile/d6-*`                                                                                                      |

Note: the first `f5.mjs vi` run on a dirty DB failed `confirm-match` with a Playwright strict-mode error (two matches rows); after `pnpm db:reset` it passes (`web/f5-vi.json`). This is script/state accumulation, not a product defect.

### 0.3 Production build (port 3200)

`E2E_PORT=3200 pnpm e2e` after `db:reset`: **26 passed, 2 failed** (`e2e-prod-3200.txt`): `court-discovery.e2e.ts:75` (R-1, still failing, major) and `tournaments.e2e.ts:40` (R2 tournament write test, out of R1 scope, as in ITA-58). `clubs-sessions.e2e.ts` 2/2 and `realtime-inbox.e2e.ts` pass. Playwright needed `PLAYWRIGHT_BROWSERS_PATH=~/Library/Caches/ms-playwright` in the agent sandbox (first run failed for missing browser binary, not a product problem).

### 0.4 Not re-run today / limits

- Typing in the simulator did not register this session (`axe type` and clipboard paste into the chat input produced no text; taps and swipes work). Typed flows (mobile sign-up, onboarding, sending a text message, comment, post text) are therefore taken from ITA-58 evidence on the same code (`r1-e2e-evidence/retro/ita11-*`, `ita23-*`, `ita28-mobile-sent.png`), not repeated today. Board offer to drive the simulator is accepted for these steps, see the task comment.
- Mobile comment / post report were not run in either session.

### 0.5 New / open defects after re-run

| Id      | Sev             | Title                                                                                                                                                                                                               | Repro                                                                                                                             |
| ------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| R-1     | **major**       | Reporting a review fails (web and mobile): "Không gửi được báo cáo.", `POST /rest/v1/reports 400`, 0 report rows of type `review`. Raised by ITA-58 (`docs/qa/r1-retro-review.md`), still failing on today's build. | `pnpm db:reset`; player1 -> Courts -> open court with other users' reviews -> "Báo cáo" on a review. `court-discovery.e2e.ts:75`. |
| D9, D11 | minor, deferred | see 0.1                                                                                                                                                                                                             |                                                                                                                                   |

**Verdict (superseded by 0.6): FAIL at first re-run** — R-1 was open. Open minors: D9, D11, and the O-1 Expo Go crash observed by ITA-58.

## 1. Environment (original ITA-32 run)

| Item                | Value                                                                                                                                                                                    |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Host                | macOS 27.2.1 (Darwin 27.2.0), Node v24.22.3, pnpm 12.23.0, Docker 28.4.0, Xcode 27.0                                                                                                     |
| Stack               | local Supabase (Docker) + `pnpm dev` (Next.js 16.4.6 dev server `http://localhost:3000`, Expo Metro `:8081`)                                                                             |
| Web                 | Google Chrome 158 (headless) driven by Playwright; screenshots 1280×900. Scripts: `docs/qa/r1-e2e-scripts/web/`                                                                          |
| Mobile              | iPhone 17, iOS 26.2 Simulator, Expo Go SDK 58.0.0, driven by Maestro 2.13.0. Flows: `docs/qa/r1-e2e-scripts/maestro/`                                                                    |
| Locales             | **vi and en** on web (language switcher / cookie) and on mobile (see D6: the in-app switch does not work in Expo Go, so Vietnamese was tested by setting the simulator language to `vi`) |
| Mail                | Mailpit `http://127.0.0.1:54324` (all auth mails read from its API)                                                                                                                      |
| Not available       | Android emulator, real phone. One mobile target (iOS Simulator) is what the task requires                                                                                                |
| Two-device realtime | web ↔ mobile chat realtime could not be completed (D4). Web ↔ web realtime was measured instead                                                                                          |

Notes on the run: tests that needed fresh users created them by signing up through the UI; seeded accounts were used for the rest (state was reset with `pnpm db:reset` at the end). The mobile deep-link/system dialogs ("Open in Expo Go?", Save Password) were dismissed by Maestro on the springboard.

## 2. Summary table

Result per flow. W = web (Chrome), M = mobile (iOS Simulator, Expo Go). Evidence file names are in `docs/qa/r1-e2e-evidence/{web,mobile}/`.

| #   | Flow                                   | W vi    | W en    | M vi             | M en               | Evidence / defect                                                                                                                         |
| --- | -------------------------------------- | ------- | ------- | ---------------- | ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| 1a  | Sign up + confirm via Mailpit          | PASS    | PASS    | FAIL             | FAIL               | web `f1-*-signup-*`, `f1-*-after-confirm`; mobile D3, D1                                                                                  |
| 1b  | Sign in / sign out                     | PASS    | PASS    | PASS             | PASS               | `f1-*-signed-out`, `f1-*-player1-feed`; mobile `m1-en-signedin`, `m1-vi-signin-form`                                                      |
| 1c  | Reset password                         | PASS    | PASS    | NOT RUN          | NOT RUN            | `f1-*-reset-form`; mobile reset mail has the same broken link (D3)                                                                        |
| 1d  | Sign in with seeded accounts           | PASS    | PASS    | PASS             | PASS               | `f1-*-player1-feed`, `mvi-1-feed`                                                                                                         |
| 2a  | Onboarding                             | PASS    | PASS    | FAIL             | FAIL               | `f1-*-onboarding`; mobile D1 (`D1-unonboarded-user-blank-screen`)                                                                         |
| 2b  | Edit profile                           | PASS    | PASS    | not run          | PASS               | `f2-*-profile-edit`; mobile `m2-en-profile-saved` (DB row checked)                                                                        |
| 2c  | Avatar                                 | PASS    | PASS    | NOT RUN          | NOT RUN            | `f2-*-avatar`; mobile picker not reached (inconclusive); HEIC will be rejected (D5)                                                       |
| 2d  | Follow / unfollow                      | PASS    | PASS    | not run          | PASS (follow)      | `f2-*-follow`; mobile `m2-en-followed`                                                                                                    |
| 3a  | Post with image                        | PASS    | PASS    | FAIL             | FAIL               | `f3-*-post`; mobile D4 + D5 (`m3-en-attached`, `m3-en-picker`)                                                                            |
| 3b  | Like                                   | PASS    | PASS    | not run          | PASS               | `f3-*-like-comment-report`; mobile `m3-en-posted` (1 like)                                                                                |
| 3c  | Comment                                | PASS    | PASS    | not run          | NOT RUN            | mobile attempt inconclusive (text autocorrected, comment not created)                                                                     |
| 3d  | Report                                 | PASS    | PASS    | not run          | PASS (report user) | web post report; mobile `m2-en-report-user` ("Report sent."). Post-report on mobile not run                                               |
| 4a  | Filters (distance, level, style, time) | PASS    | PASS    | PASS (ui)        | PASS               | `f4-*-filters`, `f4-*-time`; mobile `m4-en-filtered`, `mvi-3-find`                                                                        |
| 4b  | Send invite                            | PASS    | PASS    | NOT RUN          | PASS               | `f4-*-invite-sent`; mobile `m4-en-invite-sent` (DB row)                                                                                   |
| 4c  | Other user accepts                     | PASS    | PASS    | n/a              | PASS               | `f4-*-accepted`; mobile-sent invite accepted on web `m4-web-accept-of-mobile-invite`                                                      |
| 5a  | Club create + join (approval)          | PASS    | PASS    | n/a (O1)         | n/a (O1)           | `f5-*-club-request`, `f5-*-club-approved` (vi run flaked once, passed on re-run)                                                          |
| 5b  | Create session                         | PASS    | PASS    | n/a (O1)         | n/a (O1)           | `f5-*-session-created`                                                                                                                    |
| 5c  | Join / cancel session                  | PASS    | PASS    | not run          | PASS               | `f5-*-session-joined`; mobile `m5-en-left`, `m5-en-rejoined`                                                                              |
| 5d  | Waitlist promotion                     | PASS    | PASS    | not run          | not run            | `f5-*-waitlist`, `f5-*-promoted` (web)                                                                                                    |
| 5e  | Record result, opponent confirms       | PASS    | PASS    | n/a (record, O1) | PASS (confirm)     | `f5-*-record-form`, `f5-*-match-confirmed`; mobile `m5-en-confirmed` (result recorded on web, confirmed on mobile)                        |
| 6a  | Chat inbox                             | FAIL    | FAIL    | not run          | PASS               | D2 `f6-*-inbox-error`; mobile `m6-en-inbox`                                                                                               |
| 6b  | Chat thread, realtime                  | PASS    | PASS    | not run          | PARTIAL            | web ↔ web 811 / 820 ms (`f6-*-realtime-b`). Mobile shows history sent from web (`m6-en-thread`); live push not verified                   |
| 6c  | Send text from mobile                  | –       | –       | FAIL             | FAIL               | D4 (`m6-en-sent`)                                                                                                                         |
| 6d  | Image message                          | PASS    | PASS    | FAIL             | FAIL               | `f6-*-image-a`; mobile D4/D5                                                                                                              |
| 6e  | Block stops messaging                  | PASS    | PASS    | NOT RUN          | NOT RUN            | `f6-*-blocked-b`: blocked side gets "Can't send: one of you has blocked the other"                                                        |
| 6f  | Report conversation                    | PASS    | PASS    | NOT RUN          | NOT RUN            | `f6-*-report`                                                                                                                             |
| 7a  | Map HN/HCM markers                     | PASS    | PASS    | PASS             | PASS               | web 33 HN + 35 HCM = 68 (`f7-*-map-hn`, `f7-*-map-hcm`); mobile `m7-en-map`, `mvi-7b-map` (one aggregate marker per city at country zoom) |
| 7b  | Court page                             | PASS    | PASS    | PASS             | PASS               | `f7-*-court-page`, `m7-en-court-page`                                                                                                     |
| 7c  | Write a review                         | PASS    | PASS    | not run          | PASS               | `f7-*-review`, `m7-en-reviewed`                                                                                                           |
| 8a  | Notifications appear (badge, realtime) | PASS    | PASS    | PASS (list)      | PASS (list)        | web badge 75→76 / 76→77 (`f8-*-badge-realtime`); mobile `m8-en-notifications`                                                             |
| 8b  | Notifications page (web)               | FAIL    | FAIL    | –                | –                  | D2 (`peek-notif`)                                                                                                                         |
| 8c  | Mark all read                          | not run | not run | FAIL             | FAIL               | D8 (unread count stayed 79)                                                                                                               |
| 8d  | Admin queue: hide content              | PASS    | PASS    | n/a              | n/a                | `f8-*-admin-queue`, `f8-*-admin-hidden` (post vanishes for others, author still sees it)                                                  |
| 8e  | Admin: ban user                        | PASS    | PASS    | n/a              | n/a                | `f8-*-banned-session`: banned user's session is dropped to `/sign-in`, cannot sign in                                                     |
| 8f  | Account deletion                       | PASS    | PASS    | not run          | PASS               | `f8-*-delete-confirm`, `f8-*-after-delete-signin`; mobile `m8-en-delete-alert`, `m8-en-after-delete` (auth.users row gone)                |

"not run" = not repeated in that locale (the same flow passed in the other locale on the same target, or is covered by a defect). "NOT RUN" = could not be completed; reason in the notes or defect list. n/a = no such screen on that platform (O1).

Acceptance criteria coverage: AC1 – flows 1–8 executed on web (vi + en) and on iOS Simulator (mainly en, vi UI sweep), **but** not every flow could pass on mobile (see defects). AC2 – Quickstart verified from fresh clone: yes (transcript), with one README issue (D7). AC3 – this report + defects. AC4 – no product code changed.

## 3. Commands (evidence)

```
$ node qc/f1.mjs      # sign up/confirm/onboard/sign out/in/reset, vi then en
[PASS] F1-signup-vi  [PASS] F1-confirm-vi (mail "Xác nhận email / Confirm your email" -> /onboarding)  ... [PASS] F1-seed-signin-en
$ node qc/f4.mjs      # partners
[PASS] F4-filters-en results 17 -> 4 (20 km, level>=5, doubles)   [PASS] F4-accept-en "Player One invited you to play | Accepted"
$ node qc/f5.mjs en 21-15
[PASS] F5-session-join-en "50.000 ₫ / person · 50.000 ₫ / person when all 2 slots are filled"
[PASS] F5-waitlist-en C promoted after B left     [PASS] F5-match-record-confirm-en "... 21-14 | Confirmed"
$ node qc/f6.mjs
[FAIL] F6-inbox-en locator.waitFor: Timeout 8000ms exceeded      (page throws, see D2)
[PASS] F6-realtime-en B received without reload in 820 ms
$ node qc/f7.mjs
[PASS] F7-map-en {"79":{"markers":35,"count":"35 courts"},"01":{"markers":33,"count":"33 courts"}}
$ node qc/f8.mjs
[PASS] F8-admin-hide-content-en ... [PASS] F8-admin-ban-en ... [PASS] F8-delete-account-en
$ maestro test m5d.yaml      # mobile: opponent confirms a result recorded on web
$ docker exec supabase_db_badminton-social psql -U postgres -tAc "select count(*) filter (where read_at is null) from notifications where user_id='1111...'"
79      # before and after "Mark all as read" on mobile (D8)
```

**Port note:** the production-build check for D2 was served with `next start -p 3100` from a scratch clone. 3100 is the Paperclip control-plane port, so that server must not be used; it was stopped at the end of the run (no listener of mine remains, only Paperclip on 3100). Re-run it on another port, e.g. `PORT=3200 pnpm --filter web start --hostname 127.0.0.1`. Evidence files `web/prod-messages.png` and `web/prod-notifications.png` come from that run.

Metro log lines quoted in the defects come from `pnpm dev` output of the fresh clone.

## 4. Defects

Severity: blocker = a main flow cannot be completed; major = main flow degraded or wrong, workaround exists; minor = cosmetic/doc/test-infra.

| #   | Sev     | Area     | Title                                                                                       |
| --- | ------- | -------- | ------------------------------------------------------------------------------------------- |
| D1  | blocker | mobile   | Signed-in user who has not finished onboarding gets a blank screen (render loop)            |
| D2  | blocker | web      | `/messages` (inbox) and `/notifications` pages crash with a Realtime error                  |
| D3  | major   | mobile   | Email links for mobile are broken (`#ZgotmplZ`)                                             |
| D4  | blocker | mobile   | `crypto.randomUUID` is undefined: chat send and every image upload from the mobile app fail |
| D5  | major   | mobile   | HEIC photos (iPhone default) are rejected as "Only JPEG, PNG or WebP"                       |
| D6  | major   | mobile   | In-app language switch does nothing in Expo Go (`AsyncStorageError: Native module is null`) |
| D7  | major   | web/docs | README says to use `127.0.0.1:3000`, but the dev server does not hydrate there              |
| D8  | minor   | mobile   | "Mark all as read" has no effect and is drawn under the status bar                          |
| D9  | minor   | mobile   | Stack screens show raw route names as back labels (`(tabs)`) and overlapping headers        |
| D10 | minor   | web/test | `data-testid="cost"` is not rendered; `clubs-sessions.e2e.ts` expects it                    |
| D11 | minor   | docs     | README "see the block of player5 in settings" has no matching screen                        |

### D1 – blocker – mobile onboarding blank screen

- **Repro:** fresh clone, `pnpm dev`, iOS Simulator in Expo Go. Create a confirmed user whose profile has no level/district (sign up in the app, or `POST /auth/v1/admin/users` with `email_confirm:true`). Sign in on the sign-in screen.
- **Expected:** onboarding screen (level + district), then the feed.
- **Actual:** blank grey screen, red LogBox badge. Metro: `ERROR Maximum update depth exceeded...` repeated (1,477 occurrences in the run). The app stays blank after a full restart while the session is stored. Opening the confirm deep link (`exp://127.0.0.1:8081/--/auth/confirm?token_hash=…&type=signup`) ends in the same blank screen.
- **Check:** after `update profiles set skill_level=4, province_code='01', district_code='005'` for that user and restarting the app, the feed shows normally, so the loop is tied to `onboarded === false`.
- **Likely cause (for CTO to confirm):** `apps/mobile/app/index.tsx` always redirects a signed-in user to `/feed`, and `app/auth/confirm.tsx` does `<Redirect href="/feed" />`, but `/feed` sits inside `Stack.Protected guard={signedIn && onboarded === true}` in `_layout.tsx`. For an un-onboarded user the redirect target is not allowed, so expo-router keeps redirecting.
- **Impact:** a new user cannot sign up and onboard on mobile at all.
- **Evidence:** `mobile/D1-unonboarded-user-blank-screen.png`.

### D2 – blocker – web inbox and notifications page crash

- **Repro:** sign in as `player1@test.local`, click Messages (`/messages`) or open `/notifications`. Same on `pnpm dev` and on a production build (`next build` + `next start`, scratch clone, port 3100 then; use 3200 on re-run).
- **Expected:** conversation list / notification list.
- **Actual:** page throws `cannot add 'postgres_changes' callbacks for realtime:inbox:<userId> after 'subscribe()'` (and `realtime:notifications:<userId>`); in dev a Next error overlay, `conversation-list` / `notification-list` never render. Opening a thread by URL (`/messages/<id>`) works.
- **Likely cause:** the header badges (`MessageBadge`, `NotificationBadge`) already subscribe to the same channel names (`inbox:${userId}`, `notifications:${userId}`, `packages/core/src/chat.ts:227`, `safety.ts:49`) as the page components (`ChatInbox`, `NotificationInbox`). supabase-js returns the existing subscribed channel and `.on()` after `subscribe()` throws.
- **Impact:** no way to see chats or notifications on web (flows 6 and 8 on the main screen).
- **Evidence:** `web/f6-vi-inbox-error.png`, `web/peek-msgs.png`, `web/peek-notif.png`, `web/prod-messages.png`, `web/prod-notifications.png`.

### D3 – major – mobile email links broken

- **Repro:** sign up (or "forgot password") from the app (`redirect_to=exp://127.0.0.1:8081/--/auth/confirm`). Open the mail in Mailpit.
- **Expected:** link `exp://…/--/auth/confirm?token_hash=…&type=signup`.
- **Actual:** `<a href="#ZgotmplZ?token_hash=…&type=signup">`. The Go template engine replaces the non-http scheme in `{{ .RedirectTo }}` (`supabase/templates/confirmation.html`, `recovery.html`). The link cannot be clicked or opened on a phone.
- **Workaround used:** built the deep link by hand from the `token_hash` in the mail text, then hit D1.
- **Impact:** mobile sign-up confirmation and password reset cannot be done from the mail, contradicting the README "Local mail inbox" section.

### D4 – blocker – `crypto.randomUUID` missing in the mobile runtime

- **Repro:** mobile as `player1@test.local`: Messages → open conversation → type text → Send. Or Feed → Add photos → pick a PNG → upload.
- **Expected:** message sent / image attached.
- **Actual:** nothing is sent (DB has 0 new messages). Metro: `ERROR Uncaught (in promise) TypeError: Cannot read property 'randomUUID' of undefined` (`apps/mobile/app/chat/[id].tsx:148` uses `globalThis.crypto.randomUUID()`). For images the composer shows "Could not upload the image. Please try again." and the log shows `ReferenceError: Property 'crypto' doesn't exist` from `uploadPostImage` (`packages/core/src/feed.ts:240`); the same call is in `chat.ts:162` and `court-reviews.ts:83`.
- **Impact:** on mobile nobody can send a chat message or post/review photos.
- **Evidence:** `mobile/m3-en-attached2.png`/`m3-en-attached3.png` (error text), `mobile/m6-en-sent.png`.

### D5 – major – HEIC photos rejected on mobile

- **Repro:** mobile Feed → Add photos → pick any photo from the simulator library (HEIC).
- **Expected:** photo is converted to JPEG (the code already resizes to JPEG) and uploaded.
- **Actual:** "Only JPEG, PNG or WebP images are supported." A temporary log in a scratch copy showed `asset.mimeType = image/heic`, `fileSize 2808983`. `lib/post-images.ts`, `avatar.ts`, `chat-images.ts` and `app/court/[id].tsx` validate the picker's original mime type before conversion, and iPhone photos are HEIC by default.
- **Evidence:** `mobile/m3-en-attached.png`.

### D6 – major – mobile language switch broken in Expo Go

- **Repro:** mobile Profile → Language: tap "Tiếng Việt" (or "English"); also the switcher on the sign-in screen.
- **Expected:** UI changes language and the choice is stored.
- **Actual:** UI language does not change; each tap adds `AsyncStorageError: Native module is null, cannot access legacy storage` (`apps/mobile/lib/i18n.tsx:33` `setAppLocale`, `@react-native-async-storage/async-storage@3.1.1` in Expo Go). Vietnamese only appears when the device language is Vietnamese.
- **Evidence:** `mobile/m2-vi-switched.png` (still English), `mobile/m1-vi-signin-form.png`. The vi UI was verified by setting the simulator language: `mobile/mvi-*.png`.

### D7 – major – `127.0.0.1:3000` does not work in dev

- **Repro:** open `http://127.0.0.1:3000/sign-up` (the README suggests it "if sign-in redirects look odd") and submit the form.
- **Actual:** nothing happens. Dev log: `Blocked cross-origin request to Next.js dev resource /_next/hmr from "127.0.0.1"`. The page is not hydrated. `localhost:3000` works. Fix options: add `allowedDevOrigins` or change the README.

### D8 – minor – mobile "Mark all as read"

- On the notifications screen the button is drawn in the status-bar area; tapping it leaves `notifications.read_at` unchanged (79 unread before and after). `mobile/m8-en-notifications.png`, `m8-en-markread.png`.

### D9 – minor – mobile headers

- Chat, session, court, profile and player screens show the back label `(tabs)` (raw route group name) instead of a title. On the chat screen "Report conversation"/"Block" are drawn on top of the status bar (`mobile/m6-en-thread.png`, `mobile/m5-en-session-detail.png`).

### D10 – minor – missing test id

- `SessionDetail.tsx` renders `<Text data-testid="cost">` but the shared `Text` component does not forward it: `getByTestId("cost")` finds 0 elements on `/sessions/<id>`. `apps/web/e2e/clubs-sessions.e2e.ts` asserts on it, so that spec should fail (spec not run: needs a production build).

### D11 – minor – README

- "as player4: see the block of player5 in settings": there is no blocked-users list in web or mobile settings; block state is only visible in the chat screen (`block-toggle`).

## 5. Observations (not counted as defects)

- **O1 – parity:** the mobile app has no create-club, create-session or record-result screens (web only); mobile can join/leave sessions and confirm results. Partner invites from mobile are one tap with no court/time/message (web has a form). The admin moderation queue is web only. Decide whether this is intended R1 scope.
- Expo Go's floating "Tools" button covers the header "Profile" link in dev; I turned it off in the Expo menu to test. Not an app defect.
- Mobile map at country zoom shows two aggregate markers (HN, HCM); the web map shows 33 + 35 individual markers. Map tiles load from OpenStreetMap, so the map needs internet.
- Web Find partners page logs a console 403 for `GET /rest/v1/profiles?select=discoverable`; the toggle itself reads and writes correctly (DB checked).
- A new user's own first post is only visible to people who follow them or via "Near me" (by design); I used "Near me".
- A new user's reset-password flow lands on `/onboarding` if onboarding was not finished (by design).
- iOS "Strong Password" / "Save Password" sheets interfere with typing in the simulator; handled in the Maestro flows, not an app issue.
- The vi sign-up on web was run with the same code path as en (cookie + `profiles.locale`); mails are bilingual.

## 6. Not run / gaps

| Item                                                                           | Reason                                                                                    | Decision needed                |
| ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- | ------------------------------ |
| Mobile avatar upload                                                           | picker not reached in the run; HEIC would fail anyway (D5)                                | accept until D4/D5 fixed       |
| Mobile comment, post report, waitlist view, invite in vi, block/report in chat | blocked by D4/D1 or not repeated for time                                                 | re-test after fixes            |
| Web ↔ mobile realtime chat                                                     | mobile cannot send (D4); live push to mobile not verified                                 | re-test after D4               |
| Mobile reset password                                                          | mail link broken (D3)                                                                     | re-test after D3               |
| Android emulator / real phone                                                  | not available in this environment                                                         | accept (task needs one target) |
| `pnpm e2e` Playwright suite                                                    | not run (needs a production build on `127.0.0.1`; this run used dev server + own scripts) | optional                       |

## 7. Notes for CTO approval

Web is in good shape except D2, which hides two main screens. Mobile is not usable for a new user today (D1, D3, D4, D5). Suggested fix order: D2, D1, D4 (+ D5), D3, D6, D7, then minor items. Re-run `docs/qa/r1-e2e-scripts/` after fixes; the scripts are QA code only and are not part of the product.

## 0.6 Re-run 2: R-1 rows (ITA-49, 2026-11-28, after ITA-74/ITA-75)

Cause of R-1: the ITA-67 migration `20261128001400_reports_review_target.sql` already fixed it; the earlier 400 came from a local DB without that migration. DB confirmed on migrations up to `20261128001600` (constraint allows `review`).

| Row                                  | Web                                                                                                     | Mobile                                                                                                                                                                                                                                 | Evidence                                                                                       |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| 7d report a review                   | **PASS**: `court-discovery.e2e.ts` 4/4 on production build port 3200, incl. `:75` and admin queue `:95` | **PASS at API level, UI not driven**: mobile `court/[id].tsx` calls shared `reportContent` with `targetType:"review"`, `reason:"inappropriate"`; identical REST payload as player1 returns 201 and creates an open `review` report row | `evidence/r1-rerun/r1-court-discovery-rerun.txt`, `evidence/r1-rerun/r1-review-report-api.txt` |
| Moderation queue shows review report | PASS (`court-discovery.e2e.ts` admin check)                                                             | n/a                                                                                                                                                                                                                                    | same                                                                                           |

Limits: mobile review-report button was not tapped in the simulator this session (the report is accepted at the REST layer with the exact mobile payload). Typed mobile flows (sign-up, chat text, post+photo, mobile reset) remain on ITA-58 evidence plus board runs, as agreed by the board. `tournaments.e2e.ts:40` is R2 (ITA-35).

**R-1: Fixed.** No blocker or major is open. Open minors: D9, D11, O-1 (Expo Go crash seen by ITA-58).
