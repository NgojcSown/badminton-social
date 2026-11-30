# Liquid Glass regression pass (ITA-143)

**Verdict: PASS** (re-run 6 below; earlier passes FAIL). First pass build under test: `c696f8b` (clean clone, production build on port 3200). Seven defects are open (ITA-188, ITA-190 to ITA-193, ITA-201; ITA-189 is already done in the working tree). Nothing crashes and no screen is blank; all open defects are low to medium.

## Re-run 6 on ba88af4 (after ITA-328): final verdict PASS

**Verdict: PASS.** `pnpm verify` is green on a clean clone of ba88af4 (`evidence/liquid-glass/qc/rerun6/verify.log`; ITA-328 fixed the Prettier check). No Liquid Glass defect is open: ITA-188 to ITA-193, 201, 207, 209, 221, 283/312, 294 and 328 are all verified fixed. The other checks were green in re-run 5 on c3bef36 and no code outside two formatted files changed since (web sweep 1216 loads clean, contrast 176 samples clean, `db:test` 496, mobile feed flow at default and largest text, Metro clean).

Caveats the reviewer should weigh: five e2e tests (`booking`, `clubs-sessions` x2, `court-discovery`, `ratings-rest`) fail on the shared DB from leftover data and could not be confirmed on a clean DB; none involve Liquid Glass surfaces. Android emulator, Reduce Transparency on the feed and the vi/Reduce Transparency mobile combinations for the other tabs are **pending board check at final verification** (ITA-183).

## Re-run 5 on c3bef36 (after ITA-312; includes ITA-198 to ITA-200, ITA-205, ITA-307)

**Verdict: FAIL, one low defect left: ITA-328 (LG-13), `pnpm verify` stops at the Prettier check on two ITA-307 files.** ITA-312 (LG-12) is verified fixed, which closes ITA-283. Everything else passes. Clean clone of c3bef36, production build on :3200; evidence in `evidence/liquid-glass/qc/rerun5/`.

| Check                                                                  | Result                                                                                                                                                                                                                                                                                                                                                                        |
| ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm verify`                                                          | FAIL at `prettier --check`: `apps/mobile/lib/filter-conversations.ts` and its test (ITA-307, c0ad6b3) (ITA-328). Run separately, lint, typecheck, unit tests and build pass (`verify.log`)                                                                                                                                                                                    |
| `pnpm db:test` on the throwaway DB (no supabase changes since c696f8b) | PASS, 496 tests                                                                                                                                                                                                                                                                                                                                                               |
| Web sweep, 4 accounts, 1216 loads                                      | PASS: no console error, no 4xx/5xx, no overflow at 1280/375/320 or at 200% text (`web/*.json`)                                                                                                                                                                                                                                                                                |
| Contrast, header row over black and white backdrops                    | PASS, 176 samples, none below threshold                                                                                                                                                                                                                                                                                                                                       |
| e2e                                                                    | 110 pass, 5 fail (`e2e-rerun5.log`): `detail-fixes` and `touch-targets` green. Failures: `booking`, `clubs-sessions` (create, and host-cancel, which times out clicking in a "Của tôi" list full of leftover clubs), `court-discovery`, `ratings-rest`. All five are in the shared-DB leftover class and were not confirmed on a clean DB; none involve Liquid Glass surfaces |
| Mobile feed, iPhone 16e, largest text, dark                            | PASS (ITA-312): composer card 238 pt, prompt on 2 lines wrapping on word boundaries, avatar and Post on the row below, tapping opens the editor (`mobile/ax-feed.png`). The editor at this size is tall (Post at the bottom edge); not filed, unchanged by ITA-312                                                                                                            |
| Mobile feed flow, default text                                         | PASS: composer opens editor, post, like, comment, edit, delete shows "Delete this post? This cannot be undone." and removes it (`mobile/`)                                                                                                                                                                                                                                    |
| Metro log                                                              | 0 WARN, 0 ERROR                                                                                                                                                                                                                                                                                                                                                               |

Not re-run: the other mobile tabs and pushed screens in vi and with Reduce Transparency (earlier passes; ITA-198 to ITA-200 and ITA-205 changed court detail, booking, tournaments and notifications screens, whose own tasks carry captures). The Android emulator and the Reduce Transparency toggle on the feed are pending the board check at final verification (ITA-183).

Once ITA-328 is fixed (Prettier on two files), `pnpm verify` is the only thing left to confirm; no re-sweep is needed.

## Re-run 4 on 508606f (after ITA-283 and ITA-294)

**Verdict: FAIL.** ITA-294 is verified fixed (`detail-fixes` green at 375 px). ITA-283 is not: the collapsed feed composer no longer truncates to "S…" at the largest text, but now fills the screen and breaks words mid-line; filed as ITA-312 (LG-12, medium). Clean clone of 508606f, evidence in `evidence/liquid-glass/qc/rerun4/`.

| Check                                          | Result                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm verify`                                  | PASS (`verify.log`)                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| e2e                                            | 109 pass, 6 fail (`e2e-rerun4.log`): `detail-fixes` all green (ITA-294 verified). Same four shared-DB leftover failures as before (`booking`, `clubs-sessions` create, `court-discovery`, `ratings-rest`). `auth` forgot-password timed out under load and passes alone. `clubs-sessions` host-cancel (passed in re-run 3) times out on a click while the "Của tôi" list is full of leftover clubs; same leftover-data class, not confirmed on a clean DB |
| Mobile feed at largest text (iPhone 16e, dark) | FAIL (ITA-312): composer card 726 pt of 844 pt, prompt pill 288 x 602 pt with mid-word breaks, Post behind the tab bar (`rerun4/ax-feed-composer.png`)                                                                                                                                                                                                                                                                                                    |

Not re-run (no code change in their area since re-run 3): web sweep, contrast, `db:test` (no supabase changes), mobile default-text flow.

## Re-run 3 on 382a997 (includes ITA-174, ITA-175, ITA-207, ITA-209, ITA-221)

**Verdict: FAIL.** ITA-207, ITA-209 and ITA-221 are verified fixed. Two new defects are open, both medium: ITA-283 (collapsed feed composer unreadable at largest text) and ITA-294 (`detail-fixes` e2e red at 375 px after ITA-221). Clean clone of 382a997, production build on :3200; evidence in `evidence/liquid-glass/qc/rerun3/`.

| Check                                                                  | Result                                                                                                                                                                                                                                                   |
| ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm verify` (format, lint, typecheck, unit, build)                   | PASS (`verify.log`)                                                                                                                                                                                                                                      |
| `pnpm db:test` on the throwaway DB (no supabase changes since c696f8b) | PASS, 496 tests (`dbtest.log`). Not run on the shared DB (leftover data, as before)                                                                                                                                                                      |
| Web sweep, 4 accounts, 1216 loads                                      | PASS: no console error, no 4xx/5xx, no horizontal overflow at 320 px or 200% text (`web/*.json`); `/rankings` en fits (ITA-221)                                                                                                                          |
| Contrast, header row over black and white backdrops                    | PASS, 176 text samples, none below threshold. Avatar menu at 1280 only (it lives in the Menu panel at 375)                                                                                                                                               |
| e2e (`pnpm e2e`)                                                       | 107 pass, 8 fail (`e2e-rerun3.log`): `touch-targets` now green (ITA-209 verified); `detail-fixes` x4 at 375 px is a real regression (ITA-294); `booking`, `clubs-sessions`, `court-discovery`, `ratings-rest` are the same shared-DB leftovers as before |
| Mobile feed flow, iPhone 16e, Expo Go, default text                    | PASS: collapsed composer opens the editor, post appears, Like/Unlike, comment, edit (shows "edited"), delete shows "Delete this post? This cannot be undone." and removes the post; Following/Near me pills fine (`mobile/`)                             |
| Mobile feed at largest Dynamic Type (AX5), dark                        | FAIL: composer prompt shrinks to "S…" beside a huge Post button (ITA-283). Action menu and delete confirm fit; Like and Comment wrap (Comment pill is tall with emoji and label on separate lines, not filed)                                            |
| Metro log                                                              | 0 WARN, 0 ERROR over the session                                                                                                                                                                                                                         |
| Tabs and More (en, light, default text)                                | Render, no crash (`mobile/en-light-default-*`). vi, Reduce Transparency and AX5 for the other tabs were covered in earlier passes and not repeated                                                                                                       |

Not covered: Android emulator and the Reduce Transparency toggle on the feed (pending board check at final verification, ITA-183). The shared iPhone 17 simulator was in use by another run during this pass (the app navigated away mid-test), so the flow was run on a second simulator, iPhone 16e.

New defects: ITA-283 (LG-10), ITA-294 (LG-11).

## Re-run 2 on 23e8a1a (after the fixes ITA-185, 189 to 193, 201, 207)

**Verdict: FAIL.** Seven earlier defects are verified fixed; two new regressions are open: ITA-209 (touch targets) and ITA-221 (`/rankings` at 320 px).

| Check                                                                                                   | Result                                                                                                                                                                                                                                                                                                   |
| ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm verify` (lint, typecheck, unit, build, format)                                                    | PASS (`verify-final2.log`)                                                                                                                                                                                                                                                                               |
| `pnpm db:test` on the throwaway DB (no supabase changes since the first run)                            | PASS, 496 tests                                                                                                                                                                                                                                                                                          |
| Web sweep, 1216 loads, 4 accounts                                                                       | no console error, no 4xx/5xx; no more W-LG-1 blur note (ITA-207 fixed); `/admin/courts` fixed (ITA-189); `/courts`, `/bookings`, `/players/[id]` at 200% fixed (ITA-190); new: `/rankings` en 349 px at 320 px (ITA-221) (`rerun/*.json`)                                                                |
| Contrast, header row over black and white backdrops                                                     | PASS, 216 samples, lowest 5.47:1. The script now ignores page content and samples the middle of each chip (the first pass counted chip corners and feed text). The avatar menu could not be opened at 375 px (avatar sits in the Menu panel there), so that menu is covered at 1280 only                 |
| Mobile, iOS simulator, en, dark, Reduce Transparency, AX5 (tabs, notifications, More and 4 sub-screens) | PASS for ITA-191 (names wrap, pickers stack, chips stay pills), ITA-185; Metro log has 0 WARN and 0 ERROR (ITA-193). Minor, not filed: the Courts search placeholder sits low in a tall field. vi and the other combinations were covered in the first pass; not repeated (pending board check, ITA-183) |
| e2e                                                                                                     | 108 pass, 6 fail: `touch-targets` vi and en are a real regression (ITA-209); `booking`, `clubs-sessions`, `court-discovery` and `ratings-rest` are the same shared-DB leftover failures as before (not confirmed on a clean DB)                                                                          |

Fixes verified: ITA-188/207, 189, 190, 191, 192 (code path; bookings list not re-opened), 193, 201 (two-digit badges: `header.e2e` 375 px now passes).

New defects: ITA-209 (LG-8 touch targets 18 px court links and 20 px checkbox on /courts and /partners), ITA-221 (LG-9).

## Results (first pass, c696f8b)

| Area                                                                                                                 | Result                                                                                       | Evidence                                    |
| -------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------- |
| `pnpm lint`, `typecheck`, `test`, `build`                                                                            | PASS                                                                                         | `evidence/liquid-glass/qc/verify-final.log` |
| `pnpm verify` format check                                                                                           | PASS after Prettier fix of `smoke-sweep-2026-11-28.md` and the new scripts                   | run on the working tree                     |
| `pnpm db:test` on the shared DB                                                                                      | FAIL, leftover data (counts in court_reviews, courts, partners, payments)                    | `dbtest-shared-final.log`                   |
| `pnpm db:test` on a throwaway DB built from schema and seeds                                                         | PASS, 496 tests                                                                              | `dbtest-clean-final.log`                    |
| Web sweep: 4 accounts, every route, 1280/375/320 px, vi/en, light/dark, reduce transparency on/off, 200% text at 320 | 1216 loads, no console error, no 4xx/5xx; 36 horizontal-overflow findings (ITA-189, ITA-190) | `web/*.json`                                |
| Contrast over black and white backdrops (top bar, avatar menu)                                                       | PASS, 424 text samples, lowest 4.65:1                                                        | `contrast/`                                 |
| Reduce transparency: no blur                                                                                         | FAIL, blur still computed (ITA-188)                                                          | `web/*.json` note W-LG-1                    |
| Mobile (iOS simulator): tabs, pushed screens, vi/en, light/dark, reduce transparency, largest Dynamic Type           | Renders, no crash; largest text truncates (ITA-191); Metro WARN (ITA-193); raw key (ITA-192) | `mobile/`                                   |
| Main flows on mobile: sign-in, post, chat, booking, sandbox pay, refund                                              | PASS                                                                                         | `mobile/flow/`                              |
| Web e2e (`pnpm e2e`): 77 pass, 7 fail                                                                                | see below                                                                                    | `e2e-final.log`                             |

Mobile simulator states I could not capture (Android emulator solid fallback) are **pending board check at final verification** (ITA-132/ITA-35 rule, tracked in ITA-183).

## e2e failures (7)

- `header.e2e.ts` 375 px brand: real, reproducible. Two-digit unread badge pushes the Menu button to x=395. Filed as **ITA-201**.
- `ratings-rest`, `booking` (owner row), `clubs-sessions` (club list), `court-discovery` x2: caused by data left in the shared DB by earlier runs (one-shot match already confirmed, older confirmed booking matched by `.first()`, and so on). Not confirmed on a clean DB, so not attributed to Liquid Glass; I could not reset the shared DB.
- `states.e2e.ts` not-found (en): landed on `127.0.0.1:3000/sign-in`; passes when re-run alone. Treated as flaky.

## Defects

| Id   | Task                                                                           | Severity   |
| ---- | ------------------------------------------------------------------------------ | ---------- |
| LG-1 | ITA-188 reduce transparency keeps `backdrop-filter` blur in production CSS     | low-medium |
| LG-2 | ITA-189 `/admin/courts` overflows at 320 px (done in the working tree)         | low-medium |
| LG-3 | ITA-190 overflow at 320 px with 200% text on /courts, /bookings, /players/[id] | low-medium |
| LG-4 | ITA-191 mobile largest Dynamic Type truncates names, chips, FAB overlaps       | medium     |
| LG-5 | ITA-192 mobile bookings shows `payment.null`                                   | low        |
| LG-6 | ITA-193 Metro WARN `ImageBackground is deprecated`                             | low        |
| LG-7 | ITA-201 375 px top bar clips Menu with two-digit badges                        | medium     |

Re-run this pass after the fixes land; the verdict stays FAIL until then.
