# Liquid Glass regression pass (ITA-143)

**Verdict: FAIL.** Build under test: `c696f8b` (clean clone, production build on port 3200). Seven defects are open (ITA-188, ITA-190 to ITA-193, ITA-201; ITA-189 is already done in the working tree). Nothing crashes and no screen is blank; all open defects are low to medium.

## Results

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
