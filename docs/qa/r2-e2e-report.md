# R2 end-to-end QC report – ITA-35

**Verdict (final, section 6): PASS for web, REST and non-typed checks, with one minor test defect (R2-D3) and four typed mobile flows pending the board's final verification (ITA-38).** Earlier verdicts: FAIL (original run, R2-D1), partial (section 5).
**Commit tested:** `b6d17f8` plus the uncommitted working tree of other runs (ITA-83 was editing concurrently). Web production build (`next build` + `next start`) on **port 3200**.
**DB:** another run executed `supabase db reset` at 11:37 UTC while this run was starting (it knocked out my first e2e pass: sign-in 503). I did **not** reset the DB (Engineer owns migrations). All results below are after that reset settled. Playwright browsers: `PLAYWRIGHT_BROWSERS_PATH=~/Library/Caches/ms-playwright`.
**Evidence:** `docs/qa/evidence/r2/` (`e2e-prod-3200.txt`, `web/*.png`, vi/en x 1280/375). No product code changed.

## 1. Defects

| ID        | Severity    | Summary                                                                                                                                                                                                                                                                       |
| --------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **R2-D1** | **Blocker** | Confirming ANY match result fails: `DELETE requires a WHERE clause` (HTTP 400, code 21000). Ratings never update after confirmation, tournament scores can never be confirmed, so no tournament can progress past the first score; also breaks the R1 friendly-match confirm. |
| R2-D2     | Minor       | `court-discovery.e2e.ts:7` (map markers) fails: seeded courts now 72 and the map opens zoomed out with clusters ("36" bubble), so `map-marker` is not visible. Test expectation stale after R3 court seed; consider a sensible default zoom/fit.                              |
| R2-N1     | Note        | Seeded tournament descriptions are Vietnamese-only (shown in English UI). Cosmetic.                                                                                                                                                                                           |

### R2-D1 detail

Repro (no UI needed): `POST /rest/v1/rpc/resolve_match {p_match:"ae7c4000-0000-4000-8000-000000000002", p_confirm:true}` as `seed3@test.local` (opponent of the seeded pending match) -> `400 {"code":"21000","message":"DELETE requires a WHERE clause"}`. Same for `respond_tournament_score` as `seed7@test.local` on a freshly entered group match (E2E: `tournaments.e2e.ts:105`, status stays `awaiting_confirmation`).
Cause: `supabase/migrations/20261128001300_ratings.sql:130-131` `recompute_ratings()` runs `delete from public.rating_history;` / `delete from public.player_ratings;` without WHERE. It is fired by the status triggers when a match becomes `confirmed`. The API role `authenticator` preloads `safeupdate`, which rejects unqualified DELETE (psql superuser and `pnpm ratings:recompute` / pgTAP do not, which is why unit/db tests pass). Suggested fix: `delete ... where true` (or `truncate`-free equivalent), plus an API-level (REST) test of confirm -> rating change.
Introduced by ITA-34 (`3191913`). The R1 PASS (ITA-49) predates it, so R1 flow 5e (confirm result) is a regression.

## 2. Flow results (web, production build, port 3200, fresh seed)

| #      | Flow                                                                                                                                                                                                                                                                                                 | vi                                                                               | en    | Evidence                                                                   |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ----- | -------------------------------------------------------------------------- |
| 1      | Seeded tournaments: finished shows champion + bracket (15 matches); in-progress shows live bracket, one disputed + one awaiting-confirmation match; open lists 4/16 entries and a pending doubles-partner invite ("Waiting for your partner")                                                        | PASS                                                                             | PASS  | `web/t-*-{vi,en}-{1280,375}.png`; e2e "seeded tournaments are listed" PASS |
| 2      | Full flow: create -> open registration -> 8 players register -> approve -> generate (2 groups + knockout, 15 matches) -> enter score                                                                                                                                                                 | PASS up to score entry                                                           | n/a   | e2e run                                                                    |
| 2      | ...opponent confirms                                                                                                                                                                                                                                                                                 | **FAIL (R2-D1)**                                                                 |       | `e2e-prod-3200.txt`                                                        |
| 2      | dispute -> organiser resolves -> champion (live)                                                                                                                                                                                                                                                     | NOT RUN live, blocked by R2-D1; seeded finished/disputed states render correctly |       | seed screenshots                                                           |
| 2      | Doubles pair invite                                                                                                                                                                                                                                                                                  | seeded pending invite renders with accept/decline/withdraw; accept not exercised |       | `t-open-*.png`                                                             |
| 3      | Invalid scores rejected (21-20 shown as alert, then valid accepted)                                                                                                                                                                                                                                  | PASS                                                                             |       | e2e                                                                        |
| 4      | Leaderboard non-empty HN (19) and HCM (17); filters city/level/singles/doubles work; profile shows rating + city rank + recent matches                                                                                                                                                               | PASS                                                                             | PASS  | `rankings.e2e.ts` PASS; `web/rankings-*.png`                               |
| 4      | Ratings change after confirmation                                                                                                                                                                                                                                                                    | **FAIL (R2-D1)**                                                                 |       |                                                                            |
| 4      | Provisional badge < 5 matches                                                                                                                                                                                                                                                                        | seen on seeded rows only; not re-verified end to end                             |       | screenshots                                                                |
| ITA-72 | Direct REST select `player_ratings` / `rating_history` as signed-in user: 403 (42501); anon 401. Leaderboard RPC hides blocked pair both ways (player4 blocks player5: neither sees the other in HCM; third user sees both)                                                                          | PASS                                                                             |       | commands in this task                                                      |
| 5      | R1 regression (Playwright prod, 36 tests): 34 pass, 2 fail (R2-D1 tournament, R2-D2 map). Sign-in, feed, partners, clubs/sessions, chat/realtime, courts incl. report review (R-1 now passes), moderation, notifications, profile, booking all PASS. Friendly match confirm FAIL (R2-D1, REST repro) | PASS*                                                                            | PASS* | `e2e-prod-3200.txt`                                                        |

## 3. Mobile

Not executed in this run. Existing simulator evidence from ITA-60 (`bc33bcf`) shows leaderboard and profile rating in vi/en; I did not re-verify it. Typed mobile flows (score entry, confirm, dispute, doubles invite) need the board; steps are posted in the task comment.

## 4. Limits

- Mobile coverage not done (above); live dispute/resolve/champion not run because R2-D1 blocks it. Re-run after the fix.
- Working tree included other runs' uncommitted edits.

## 5. Re-run after fix ITA-105 (`e1d6f30`, 2026-11-28)

Rebuilt web prod on 3200 from main `ab5fc52`; migration `20261128001800` applied. **No `db reset`** (board instruction: Engineer owns migrations; the CTO asked for a fresh reset but the board instruction is newer-binding, so I did not reset the shared stack). Full Playwright run: **38 passed, 1 failed** (`e2e-prod-3200-rerun.txt`).

- **R2-D1: FIXED.** `tournaments.e2e.ts` passes (opponent confirm -> `confirmed`, standings visible); E2E Cup matches confirmed in DB; `rating_history` grew 576 -> 586, i.e. ratings change after confirmation.
- **R2-D2: FIXED.** `court-discovery.e2e.ts` map test passes.
- `ratings-rest.e2e.ts` fails here only because the DB is not fresh: seeded match `ae7c...0002` is already confirmed (`result already confirmed`, 23514), not the safeupdate error. It must be run right after a `pnpm db:reset`. **Open: needs a fresh reset by the Engineer/board to close this one test.**
- Still not run: mobile re-verification and typed mobile flows, live dispute->resolve->champion, provisional badge end to end.

## 6. Final run on a fresh DB (2026-11-28, board-authorised one-time `pnpm db:reset`)

Board comment 8e3e57ac: one reset allowed for this task; typed mobile flows are not an ITA-35 blocker and move to final verification (ITA-38). Reset ran clean (all migrations incl. `20261128001800`, all seeds, media). Web prod build on port 3200, HEAD `f465b51`-era working tree (other runs' uncommitted edits present).

- **`ratings-rest.e2e.ts`: PASS straight after the reset** (`evidence/r2/ratings-rest-fresh-3200.txt`). Confirming seeded match `ae7c4000-...-0002` through `resolve_match` succeeds and ratings update. R2-D1 is closed.
- **Full suite (excluding ratings-rest, already consumed): 45 passed, 1 failed** (`evidence/r2/e2e-prod-3200-final.txt`). An earlier pass of the same suite (`e2e-prod-3200-final` first run, 5 failures) was invalid: it ran in the same checkout as ITA-80's builds and shared `test-results/`, so Playwright artifact files vanished (ENOENT) and a header rewrite was mid-edit. Re-run with `--output /tmp/...` after the other build finished: auth, feed, clubs-club tests all pass.
- Tournaments (incl. register 8, approve, generate bracket, invalid then valid score, opponent confirm, standings), rankings filters, profile rating, notifications, payments, booking, moderation, courts, chat/realtime: PASS.
- **R2-D3 (Minor, test defect, no product bug):** `clubs-sessions.e2e.ts:108` expects the English text "This session was cancelled" but on a fresh DB `player1` is `vi`, so the page correctly shows "Buoi choi da bi huy" (screenshot: cancel worked, the confirm dialog flow worked). The test passed on a used DB only because an earlier test left the locale as `en`. Fix: assert on a testid or set locale in the test. Introduced with ITA-81 (`2c71f78`).
- Mobile (no typing): ITA-60 simulator evidence in `evidence/r2/mobile/` (leaderboard, profile rating, tournaments list, messages). Not re-driven this run.

**Pending board check at final verification (ITA-38), typed mobile flows, vi and en:**

1. Sign in as `player1@test.local` -> Tournaments -> "Cau Giay Doubles Open" -> accept the doubles-partner invite.
2. "Sai Gon Mua Mua Cup" as `seed4@test.local`: enter 21-14, 21-17 on a match waiting for the opponent, then confirm it as the opponent.
3. As organiser, resolve the disputed match; confirm the champion shows after the final.
4. Rankings filters, then a profile with <5 matches shows the provisional badge.

**Note for the Engineer:** `pnpm install --frozen-lockfile` fails on a clean checkout of `de7359d` ("duplicate mapping key: react-native", pnpm-lock.yaml 2730:7); the working-tree lockfile installs fine, so a fix is uncommitted.
