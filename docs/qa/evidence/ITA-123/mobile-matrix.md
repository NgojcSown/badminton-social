# Mobile smoke matrix (ITA-123, 2026-11-28)

Device: iPhone 17 and iPhone 16e simulators, iOS 26.2, Expo Go (SDK 58), Metro started from the working tree (HEAD `190ba45` plus uncommitted ITA-126 fix) on port 8090. Accounts: player1 (vi, then en), player2 (en). Metro log checked after every step: **no `ERROR` and no red screen in the whole run**. Screenshots: `docs/qa/evidence/ITA-123/mobile/`.

| Screen / action | vi | en | Note |
| --- | --- | --- | --- |
| Feed tab (list, composer, tabs Following/Near) | PASS | PASS | |
| Feed: report sheet, comments toggle | PASS | PASS(vi only opened) | |
| Header bell → notifications | PASS | PASS | relative time works after ITA-126 fix; open the 4 row types: session reminder, booking, tournament invite, like → each lands on a valid screen |
| Notification row "liked your post" / "accepted your invite" | PASS | PASS | lands on the feed, not the post or player (minor, M-3) |
| Avatar → More menu | PASS | PASS | |
| More → Profile (edit form, language, sign out, public profile, notifications, bookings, delete account) | PASS | PASS | delete-account alert opens and cancels |
| More → Rankings | PASS | NOT RUN | |
| More → Tournaments (list, filters) → tournament detail (in progress, registration open with partner invite) | PASS | PASS | |
| More → My bookings, cancel booking | PASS | PASS | cancel runs immediately, refund notification arrives |
| Find tab: search, My availability, Invites, "Invite to play" | PASS | PASS | |
| Clubs tab: Clubs, Sessions, Mine → club detail | PASS | PASS | |
| Session detail (join/leave, cancel session) | PASS | PASS | **M-1**: "Cancel session" cancels with no confirmation |
| Courts tab: list, filters, province picker, map view, suggest-a-court (+ validation) | PASS | PASS | |
| Court detail: hours, availability grid, slot select, hold, payment options | PASS | NOT RUN | |
| Pay online (sandbox) → in-app browser → "Pay success" | PASS | NOT RUN | checkout page loads (slowly, blank for ~10 s the first time) |
| Pay result return to the app (`/pay/result`) | NOT RUN | NOT RUN | return deep link opened another Expo Go project (the simulator was shared with the ITA-130 spike); could not verify |
| Messages tab → chat thread, chat menu (report/block) | PASS | NOT RUN | |
| Player profile (public) | PASS | PASS | |
| Sign out, sign in, sign up, forgot password | PASS | PASS | **M-2**: the large screen title is hidden under the header on all three auth screens (both locales) |
| Reset password, onboarding, `auth/confirm` | NOT RUN | NOT RUN | need an email link / a brand-new account |
| Other accounts (admin, owner) on mobile | n/a | n/a | admin and owner consoles are web-only |

Mobile findings (all minor/medium, none crash or blank):

- **M-1 (medium)** Session screen: **Cancel session** cancels immediately, no confirmation (`a5e55100-…0001` was cancelled during the test and restored by SQL). Cancel booking has the same behaviour (documented as intended, free-cancel window shown).
- **M-2 (medium)** Sign-in, sign-up, forgot-password: the big heading ("Sign in to your account", "Create an account", "Forgot password") is drawn under the translucent navigation header and is cut off (`docs/qa/evidence/ITA-123/mobile/signin-en.png`, `signin-vi.png`).
- **M-3 (low)** Notification rows "X liked your post" and "X accepted your invite" open the feed, not the post / profile / tournament.
- **M-4 (low)** en plural: "Trần Quốc Bảo and 1 others liked your post".
- **M-5 (low)** After the session is cancelled the screen still offers "Cancel my spot".

## Update 2026-11-30 (re-run on 5dc3c32)

This matrix is the 2026-11-28 first run. The rows marked NOT RUN, M-1..M-5 and the en passes were re-run after the fixes; the per-screen vi/en result table is in `docs/qa/smoke-sweep-2026-11-28.md` ("Re-run 3"), screenshots in `docs/qa/evidence/ITA-123/rerun/`. Result: all rows PASS in vi and en, no Metro `ERROR`; open: L-1 (ITA-180, "1 courts" en plural, low).
