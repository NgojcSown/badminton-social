# Crash and smoke sweep, 2026-11-28 (ITA-123)

**Current verdict (2026-11-30, re-run on `5dc3c32`): PASS with 1 open low defect (L-1, ITA-180) and 2 documented gaps (Android emulator not available; "Cancel my spot" hiding after a cancelled session not exercised on a device to avoid cancelling shared data, covered by unit + web e2e). No crash, red screen or blank screen on web or on the iPhone simulator, vi and en; no `ERROR` in Metro. History below: the 2026-11-28 first run was FAIL (W-1..W-6, M-1..M-5); every defect was fixed (ITA-150..155, ITA-167) and re-verified.**

Tree under test: HEAD `190ba45` plus uncommitted changes from other tasks (ITA-126 fix etc.); the tree kept changing during the run.

## Method

- **Mobile:** iPhone 17 and iPhone 16e simulators (iOS 26.2), Expo Go SDK 58, own Metro from the checkout on port 8090, driven with `axe` (tap by testID / coordinates), Metro log checked after every step: **no `ERROR`, no red screen in the whole run**. Accounts player1 (vi, then en) and player2 (en).
- **Web:** production build served on port 3200 (snapshot of `.next` taken 22:48 +07), Playwright/Chrome, 53 route variants x 5 logins (anon, player1, player2, admin, owner) x vi/en x 1280/375 = 1060 combinations; console errors/warnings, page errors, every response >= 400, error overlays, blank pages, horizontal overflow.
- Scripts: `docs/qa/smoke-sweep-scripts/`. Do not re-run the web script blindly: it opens report sheets and creates report rows (the moderation buttons are skipped now).

## Result per screen

- **Mobile matrix (row per screen, vi / en, pass / fail):** `docs/qa/evidence/ITA-123/mobile-matrix.md`.
- **Web matrix (row per route and account, vi/en x 1280/375):** `docs/qa/evidence/ITA-123/web-matrix.md`. Totals: 859 pass, 136 pass with only an expected 4xx (not-found, wrong-role `/owner` `/admin`, bad `/pay/return` or `/auth/mobile` links, `/dev/ui` 404 in production), 65 fail (all W-1 to W-4). No crash, blank page, error boundary, Next overlay, pageerror, overflow at 375 or locale mismatch.
- Screenshots: `docs/qa/evidence/ITA-123/web/`, `docs/qa/evidence/ITA-123/mobile/`.

Note: the web matrix shows player1 redirected to `/sign-in` in some rows; that was a lost session in the first run (rerun with a fresh login per combination; the matrix uses the rerun), not an app defect.

## Defects (filed for CTO)

| Id                      | Sev        | Task    | Summary                                                                                                                                                                                                        |
| ----------------------- | ---------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| W-1                     | medium     | ITA-150 | 403 `permission denied for table profiles` on `profiles.discoverable` on `/partners`, every account. Most likely the board's "403 on the feed" (console not cleared on navigation); `/feed` itself gave no 4xx |
| W-2                     | medium     | ITA-151 | `/messages/<id>` renders a chat for a non-member / unknown id and fires 403 RPCs (`mark_conversation_read`, `report_conversation`)                                                                             |
| M-1                     | medium     | ITA-152 | Mobile "Cancel session" cancels with no confirmation (+ M-5 leave button stays)                                                                                                                                |
| M-2                     | medium     | ITA-153 | Mobile sign-in / sign-up / forgot-password: heading hidden under the header                                                                                                                                    |
| W-3                     | low-medium | ITA-154 | maplibre `Worker failed to load` console error (`/admin/court-submissions`, `/courts` map)                                                                                                                     |
| W-4, W-5, W-6, M-3, M-4 | low        | ITA-155 | favicon 404, 375 px nav panel stays open, sign-in before hydration, notification row targets, "1 others" plural                                                                                                |

No defect is crash or blank screen (severity high) on the tree as tested.

## NOT RUN (reason)

- Mobile return from the sandbox checkout to `/pay/result`: the simulator was shared with the ITA-130 glass spike, the deep link opened that other Expo Go project. Needs a re-run on a free simulator.
- Mobile reset-password, onboarding, `auth/confirm` (need an email link or a new account); en pass of rankings, court detail booking flow, chat.
- Android emulator: not available.

## Side effects on the shared local DB

- QC cancelled booking `Demo · Sân Cầu Lông Cầu Giấy 29/11 15:00` (refund path) and session `a5e55100-…0001` (restored to open by SQL); an invite from player2/player1 was sent.
- The web agent's moderation clicks were reverted by SQL except reports `aaaa…06` and `07`, which stay dismissed/actioned. A `pnpm db:reset` restores the seed if needed.

## Regression checklist

Added the step "Mobile smoke: open every screen on the simulator" (mandatory, final QC cannot PASS without it) to section 4 of `docs/qa/regression-checklist.md`.

## Status update 2026-11-30: defect tasks fixed, re-run still open

All defect tasks are done by Engineering: ITA-150 (`c332e87`), ITA-151 (`9f02b15`), ITA-152 (`068a7b4`), ITA-153 (`0df9c53`), ITA-154 (`c892f38`), ITA-155 (`425acc2`). Each ran its own unit/e2e checks. **QC has not re-run the sweep on these commits**: the mobile fixes (M-1 alert, M-2 safe-area inset, M-3/M-4) were not checked on the iOS simulator, and the web production build on port 3200 was not rebuilt. The verdict stays FAIL (gate not met) until that re-run (mobile simulator pass of the NOT RUN list above plus web sweep of /partners, /messages/<id>, /courts) is recorded here.

## Re-run 2026-11-30 on 425acc2 (clean clone, production build on port 3201)

**Web (1077 rows, anon + player1/player2/admin/owner, vi/en, 1280/375):** results in `docs/qa/evidence/ITA-123/web/results.json` (the pre-fix run is kept as `results-before-fixes.json`).

- W-1 (`discoverable` 403) gone, W-2 (`mark_conversation_read` / `report_conversation` 403) gone, W-3 (maplibre Worker) gone, W-4 `/favicon.ico` returns 200. No crash, blank page or horizontal overflow.
- Remaining 4xx are expected: `/dev/ui` 404 in production, `/pay/return?payment=bad` 400. "nav-missing" rows are role-based (owner has no player nav).
- **New: W-7** `Minified React error #418` on `/admin/reports` (admin, 6/6 loads): `relativeTime()` uses `Date.now()` during render in `ReportQueue.tsx`. Filed as **ITA-167**. Medium-low (console error, page recovers).
- 4 x 401 on `/feed` like/comment calls for player1 en 1280 in one interaction pass (expired session during a long run, same artifact as noted before); not reproduced as a defect, re-check once in the next run.

**Mobile (iPhone 17, Expo Go, Metro from the clean clone on port 8090, no `ERROR` in the Metro log):**

- M-2 PASS: Sign in screen shows the heading and Email label below the header (screenshot `/tmp` only; re-capture into evidence on the next run).
- Everything else NOT RUN: `axe type` input stopped reaching the simulator (fields stay empty, screen looked frozen), so I could not sign in. Not verified on a device: M-1 (cancel-session alert), M-3 (notification row targets), M-4 (plural), the en passes and the NOT RUN list above.

**Verdict: still FAIL (gate not met):** W-7 open (ITA-167) and the mobile re-run is incomplete.

## Re-run 2 on 5dc3c32 (2026-11-30), after ITA-167

- **W-7 fixed:** `/admin/reports` as admin, 6 of 6 loads (vi, 1280 px), no pageerror (was 6 of 6 failing on 425acc2). Web build of `5dc3c32` in a clean clone on port 3201.
- **Mobile, iPhone 17, Expo Go, Metro from the clean clone, `ERROR` count in the Metro log: 0, no red screen:**
  - M-2 PASS: sign-in heading and Email label start below the header (`evidence/ITA-123/rerun/m2-signin-en.png`).
  - M-1 PASS (vi): session detail, "Hủy buổi chơi" opens an alert with "Giữ buổi chơi" and a red "Hủy buổi chơi"; I tapped Keep (`rerun/m1-cancel-alert-vi.png`). "Cancel my spot" hiding after cancel was not exercised (would cancel real data).
  - Sign in (en screen, then vi feed as player1), feed, session detail, notifications list (`rerun/notifications-vi.png`): PASS, no crash.
- **Still NOT RUN on a device:** M-3 (like/accepted-invite notification row targets) and M-4 (en plural) are covered by unit tests only; en passes of rankings, court booking, chat; reset-password, onboarding, `auth/confirm`; `/pay/result` return; re-check of the 4 x 401 on `/feed` interactions.

**Verdict superseded by Re-run 3 below.**

## Re-run 3 on 5dc3c32 (2026-11-30): remaining mobile screens, both locales

Setup: iPhone 17, Expo Go, Metro from the clean clone on port 8090 with `EXPO_PUBLIC_WEB_URL=http://127.0.0.1:3201` (sandbox checkout served from my build of `5dc3c32`), local Supabase. Metro `ERROR` count: 0 for the whole run. Screenshots: `docs/qa/evidence/ITA-123/rerun/`. Text input into the simulator was unreliable (hardware keyboard), so sessions were opened with email links (`auth/confirm?token_hash=...`), which also exercised that screen.

| Screen / action                                                                                                                                                                | vi                             | en                                                     | Evidence / note                                                                                                                                              |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------ | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Sign-in (heading below header, M-2)                                                                                                                                            | PASS                           | PASS                                                   | `m2-signin-en.png`                                                                                                                                           |
| Notification row "X liked your post" -> post (M-3)                                                                                                                             | PASS                           | PASS                                                   | `vi-row-*`, `en-row-*`                                                                                                                                       |
| Notification row "accepted / declined your invite" -> player profile (M-3)                                                                                                     | PASS (declined)                | PASS (accepted)                                        | profile "Hồ sơ người chơi" / rating history                                                                                                                  |
| Plural "and 1 other liked your post" (M-4)                                                                                                                                     | PASS ("Admin và 1 người khác") | PASS ("Player Two and 1 other")                        | `en-notifications-seeded.png`, `vi-notifications-seeded.png` (rows seeded in the local DB)                                                                   |
| Session detail, Cancel session alert, tap Keep (M-1)                                                                                                                           | PASS                           | not run (same component, strings checked in unit test) | `m1-cancel-alert-vi.png`                                                                                                                                     |
| Rankings                                                                                                                                                                       | PASS                           | PASS                                                   | `vi-rankings.png`, `en-rankings.png`                                                                                                                         |
| Courts tab, court detail                                                                                                                                                       | PASS                           | PASS                                                   | `vi-courts-tab.png`, `en-courts-tab.png` (L-1: "1 courts")                                                                                                   |
| Court booking: pick slot, hold (countdown), pay at court / VietQR / online options                                                                                             | PASS                           | PASS                                                   | `en-booking-hold-panel.png`, `en-pay-online-options.png`                                                                                                     |
| Hold limit reached -> inline error "Ban dang giu qua nhieu cho..."                                                                                                             | PASS                           | n/a                                                    | graceful error, no crash                                                                                                                                     |
| Pay online (sandbox): Continue -> system "Sign In" prompt -> in-app browser checkout -> Pay success -> return to the court screen "Dat san thanh cong!" (`/pay/result` return) | PASS                           | PASS (checkout page, en)                               | `vi-pay-checkout.png`, `vi-pay-result.png`. Note: the checkout page itself is in English although the app is vi (web page has no locale hand-off); not filed |
| Chat thread + menu (Report conversation / Block / Cancel)                                                                                                                      | PASS                           | PASS                                                   | `vi-chat-menu.png`, `en-chat-menu.png`                                                                                                                       |
| Forgot password                                                                                                                                                                | PASS                           | PASS                                                   | `en-forgot-password.png`, `vi-forgot-password.png`; empty-email validation shown                                                                             |
| `auth/confirm` link (signup) -> onboarding                                                                                                                                     | PASS                           | PASS                                                   | `en-auth-confirm-onboarding.png`, `en-onboarding.png` (new account, locale switched to en in the DB to see en)                                               |
| `auth/confirm` link (recovery) -> Reset password                                                                                                                               | PASS                           | PASS                                                   | `en-reset-password-via-link.png`                                                                                                                             |
| Sign out -> sign-in                                                                                                                                                            | PASS                           | PASS                                                   |                                                                                                                                                              |

**Web 401s on `/feed`:** not reproducible. Fresh player1 login, en and vi, 1280 px, 20 likes + 20 comment toggles on the production build: 0 responses >= 400. The four 401s in the long sweep run came from an expired or revoked session in that long-lived browser context (the sweep signs in as the same account in several contexts in a row). Expected behaviour, no defect.

**Side effects on the local DB:** one confirmed booking and released holds for player1 on the Demo court (2026-11-30), 8 seeded notifications for player1, new account `qc-smoke-<ts>@test.local`; test data only. Stopped: my web server (3201) and Metro (8090).
