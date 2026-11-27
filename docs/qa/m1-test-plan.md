# M1 Foundation – Test plan (QC)

Scope: ITA-6 (M1-01 monorepo), ITA-7 (M1-02 Supabase/DB/RLS), ITA-8 (M1-03 i18n),
ITA-9 (M1-05 UI + shells), ITA-10 (M1-04 CI), ITA-11 (M1-06 Auth).
Source of truth for acceptance criteria (AC): the task descriptions, as rescoped by the CTO on 2026-11-28 (plan `r1-tech-plan` rev 3: local-only goal; consents/age-16 and Google/Apple OAuth removed; seeded test accounts, local mail inbox and Expo Go over LAN added). If a task's AC numbering changes again, re-map via the coverage table before reviewing. Source plan: `r1-tech-plan` on ITA-5.
Evidence format: see `evidence-template.md`. Smoke steps: see `regression-checklist.md`. Environment: see
`environment.md` (setup + known gaps).

Conventions
- Test ID = `T<task>-<nn>`; `-N` suffix in the ID column = negative case (marked **NEG**).
- "Evidence" = what QC pastes in the review comment (command + output, screenshot, log).
- Run on a clean checkout of the commit under review (`git clean -fdx` on a throw-away clone), never on the
  engineer's dirty tree. Never edit product code during review; for negative cases, break things in a scratch
  copy/branch and revert (`git checkout -- .`).
- Placeholders: `<WEB>` = http://localhost:3000, `<MAIL>` = Mailpit (default http://127.0.0.1:54324),
  `<API>` = http://127.0.0.1:54321. Confirm ports with `pnpm exec supabase status`.

---

## ITA-6 · M1-01 Monorepo scaffold

| ID | AC | Preconditions | Steps | Expected | Evidence |
|---|---|---|---|---|---|
| T6-01 | 1 | Clean clone, Node 24, pnpm pinned version | `pnpm install && pnpm build && pnpm lint && pnpm typecheck && pnpm test` | Every command exit 0 (`echo $?` after each) | Command + tail of output + exit codes |
| T6-02 | 1 | T6-01 passed | `pnpm install --frozen-lockfile` on a fresh clone | Exit 0, lockfile unchanged (`git status` clean) | Output, `git status --short` |
| T6-03 | 2 | Install done | `pnpm --filter web dev`; `curl -s <WEB>` and open in browser | HTTP 200; page shows the value exported from `@bsn/core` (name documented in README) | curl grep of the value, screenshot |
| T6-04 | 3 | Install done | `pnpm --filter mobile start`; open in iOS Simulator (press `i`) | Metro starts, bundle succeeds, home screen shows value from the same shared package | Metro log excerpt, simulator screenshot |
| T6-05 | 4 | Install done | `grep -R '"strict"' tsconfig*.json apps/*/tsconfig*.json packages/*/tsconfig*.json`; check configs extending `packages/config` base | `strict: true` effective in every workspace (verify with `pnpm exec tsc --showConfig -p <ws>`) | List of workspaces + `strict` value |
| T6-06 | 4 | Install done | `grep -RIn "from '\.\./\.\./\(packages\|apps\)" apps packages --include=*.ts --include=*.tsx` | No relative imports crossing package boundaries; cross-package imports use workspace names | grep output (empty) |
| T6-07 | 5 | – | Read README: prerequisites (Node, pnpm, Docker), install, run commands; run each command verbatim | Documented commands work as written; board brief text preserved | Checklist of commands run, README diff |
| T6-08 | 6 | – | `git ls-files \| grep -E '(^\|/)\.env($\|\.)' ` ; `git grep -nEi "(service_role\|secret\|api[_-]?key)\s*[:=]\s*['\"][A-Za-z0-9]"` | Only `.env.example` tracked (no real values); no secrets | Command output |
| T6-N1 **NEG** | 1 | Scratch copy | Add `const x: number = "a";` in `packages/core/src` → `pnpm typecheck` | Non-zero exit, error names file/line | Output + exit code, then revert |
| T6-N2 **NEG** | 1 | Scratch copy | Break the real test in `packages/core` (change an expected value) → `pnpm test` | Non-zero exit, failing test named | Output + exit code, then revert |
| T6-N3 **NEG** | 4 | Scratch copy | Introduce an unused var / unformatted file → `pnpm lint`, `pnpm format:check` | Non-zero exit | Output, then revert |
| T6-N4 **NEG** | 2 | Port 3000 free | Start web with `@bsn/core` export renamed in scratch copy | Build/dev fails loudly (not a blank page) | Output, then revert |

## ITA-7 · M1-02 Local Supabase + DB baseline

Preconditions for all: Docker engine healthy (`docker info` exit 0), ITA-6 merged, ports 54321–54324 free.

| ID | AC | Steps | Expected | Evidence |
|---|---|---|---|---|
| T7-01 | 1 | `pnpm db:start` | Stack up; `pnpm exec supabase status` lists API/DB/Studio/Mailpit URLs | status output |
| T7-02 | 1 | `pnpm db:reset` | Migrations + `seed.sql` applied, exit 0, no ERROR lines | Output tail |
| T7-03 | 1 | `pnpm db:reset` a second time | Idempotent: exit 0 again | Output |
| T7-04 | 2 | `pnpm db:test` | pgTAP: all tests pass, summary `Result: PASS` | Full pgTAP summary |
| T7-05 | 2 | Review `supabase/tests/*.sql` vs policies | Each policy (profiles select/update, regions select) has ≥1 allowed and ≥1 denied assertion | Policy → test mapping table in the review comment |
| T7-06 | 3 | `curl -X POST <API>/auth/v1/signup -H "apikey: <anon>" -H 'Content-Type: application/json' -d '{"email":"qc1@example.test","password":"Passw0rd!","data":{"display_name":"QC One","locale":"en"}}'` then `psql` select | Exactly 1 `profiles` row, `locale='en'`, `display_name='QC One'` | curl output + SQL result |
| T7-07 | 3 | Same signup without `locale` metadata | `locale='vi'` | SQL result |
| T7-08 | 4 | `pnpm db:types && git diff --exit-code packages/core/src/db/types.ts && pnpm typecheck` | No diff, typecheck exit 0 | Output |
| T7-09 | 5 | `select count(*) from regions where level='district'` split by province; check vi+en names not null/empty | All districts of Hà Nội and TP.HCM present; source + count stated in hand-off and matches DB | SQL counts, source URL/name |
| T7-10 | 6 | `git ls-files` + grep for keys; read README "Local database" | No secrets; section explains start/reset/test, Mailpit and Studio URLs | grep output |
| T7-11 | 6 | `grep -RIn service_role apps packages/*/src` | No service-role key in client code or `.env.example` values | grep output |
| T7-12 | 3 | Count `profiles` after signup of 2 users | Trigger fires once per user (no duplicate rows) | SQL |
| T7-N1 **NEG** RLS | 2 | As user A (JWT via signin), `update profiles set display_name='x' where id=<B>` | 0 rows updated (denied) | SQL/REST response |
| T7-N2 **NEG** RLS anon | 2 | Unauthenticated (anon key only) `select * from profiles`; `insert into profiles` | Select returns 0 rows/denied; insert denied | REST responses |
| T7-N3 **NEG** RLS regions | 2 | As authenticated user and as anon: `insert/update/delete` on `regions` | All denied (public read only) | Output |
| T7-N4 **NEG** RLS profiles | 2 | As user A: `insert into profiles` with `id=<B>`; `update profiles set id=<B>` on own row | Both rejected by RLS | Output |
| T7-N5 **NEG** types stale | 4 | Scratch: add a column in a new migration, `pnpm db:reset`, don't regen types, run the staleness check | Check exits non-zero | Output, then revert |
| T7-N6 **NEG** pgTAP breaks | 2 | Scratch: flip one assertion → `pnpm db:test` | Non-zero exit, failing test named | Output, then revert |
| T7-N7 **NEG** invalid locale | 3 | Signup with `locale:"fr"` | Rejected or coerced to `vi` per spec (record behaviour; must not store `fr`) | SQL |

## ITA-8 · M1-03 i18n vi/en

| ID | AC | Preconditions | Steps | Expected | Evidence |
|---|---|---|---|---|---|
| T8-01 | 1 | Web dev server, fresh browser profile (no cookies), browser language vi-VN | Open `<WEB>` | UI is Vietnamese, `<html lang="vi">` | Screenshot, DOM `lang` |
| T8-02 | 1 | T8-01 | Use switcher → English | Text switches to English without page reload (watch no navigation in DevTools Network/`performance.navigation`), `<html lang="en">` | Screenshot before/after |
| T8-03 | 1 | T8-02 | Reload; open new tab | English persists (cookie set); URL has no locale prefix | Cookie screenshot |
| T8-04 | 1 | Fresh profile, browser language en-US | Open `<WEB>` | English on first visit | Screenshot |
| T8-05 | 1 | Fresh profile, browser language fr-FR / ja | Open `<WEB>` | Falls back to Vietnamese | Screenshot |
| T8-06 | 1 | Simulator, fresh app install, device language vi | Start mobile | Vietnamese | Screenshot |
| T8-07 | 1 | T8-06 | Switch to English via switcher | Switches (restart not required or documented), then kill + relaunch app | English persists (AsyncStorage) | Screenshots before/after relaunch |
| T8-08 | 1 | Server and client components | Inspect a server-rendered string (curl `<WEB>` with cookie `locale=en`) and a client-component string | Both translated in chosen locale in SSR HTML | curl output |
| T8-09 | 2 | Clean tree | Delete key `auth:...` from `en` namespace → `pnpm test` | Fails, message names the missing key (**NEG**, see N1) | – |
| T8-10 | 3 | – | Run formatter tests; `node -e` / vitest for `formatCurrencyVND(150000)` | vi → `150.000 ₫` (note NBSP/regular space exactly as test asserts); en output matches documented value | Test output, doc quote |
| T8-11 | 3 | – | Date tests in vi and en with tz `Asia/Ho_Chi_Minh`; run with `TZ=UTC` and `TZ=America/Los_Angeles` | Same output regardless of host TZ | Three test runs |
| T8-12 | 3 | – | Check `formatDate/DateTime/Relative/Number` exist and are covered for both locales | Tests present and pass | Test list |
| T8-13 | 4 | – | `grep -RInE ">[^<{]*[A-Za-zÀ-ỹ]{3,}[^<{]*<" apps/web/app apps/mobile/app` and `grep -RInE "<Text[^>]*>\s*[A-Za-z]"` | No hard-coded user-facing strings in placeholder screens (allow-list documented) | grep output |
| T8-14 | 5 | – | `pnpm build && pnpm lint && pnpm typecheck && pnpm test` | All exit 0 | Output |
| T8-15 | 6 | – | Read README "Adding translations"; follow it to add a dummy key in both locales | Steps work; typed key autocompletes/compiles; revert afterwards | Diff + output |
| T8-16 | 1 | – | Search for `profiles.locale` hook point | TODO referencing M1-06 present, no DB call yet | grep output |
| T8-N1 **NEG** missing key | 2 | Scratch | Remove one key from `en` → `pnpm test` | Non-zero; message includes namespace + key name | Output, revert |
| T8-N2 **NEG** empty string | 2 | Scratch | Set a `vi` value to `""` → `pnpm test` | Non-zero (no empty strings rule) | Output, revert |
| T8-N3 **NEG** typed key | 2 | Scratch | Use `t('auth:doesNotExist')` in a screen → `pnpm typecheck` | TS error | Output, revert |
| T8-N4 **NEG** corrupt cookie | 1 | Set cookie `locale=xx` | Reload web | Falls back to `vi`, no crash/500 | Screenshot, status code |
| T8-N5 **NEG** garbage persisted | 1 | Mobile: stored locale `zz` (via dev tools/AsyncStorage clear step documented) | Launch | Falls back to `vi`, no crash | Screenshot/log |

## ITA-9 · M1-05 Design tokens, components and shells

| ID | AC | Preconditions | Steps | Expected | Evidence |
|---|---|---|---|---|---|
| T9-01 | 1 | Web running | For each of Feed, Find partners, Clubs, Courts, Messages, Profile at 375px and 1280px: open route | All 6 render inside shared layout; no horizontal scroll (`document.documentElement.scrollWidth <= innerWidth` in console) | 12 screenshots, console result |
| T9-02 | 1 | 375px | Open nav | Nav collapses to menu; menu opens/closes, links work; language switcher slot present | Screenshot |
| T9-03 | 2 | iOS Simulator (iPhone 17) | Tap through 5 tabs: Feed, Find, Clubs, Courts, Messages | Each tab shows its placeholder; Profile reachable from header | Recording or 5 screenshots |
| T9-04 | 2 | Android emulator available? | Same as T9-03 on Android | Same | Screenshots, or "NOT RUN – no emulator" (gap noted to CTO) |
| T9-05 | 3 | Both apps running | Change one color token in `packages/ui` (scratch), reload web and mobile | Both reflect new color | Before/after screenshots, diff, then revert |
| T9-06 | 4 | – | `pnpm --filter web test` | Button states (primary/secondary/ghost, loading, disabled) and TextInput error rendering are covered and pass | Test output (names) |
| T9-07 | 5 | vi default | Inspect all shell labels in vi and en | All labels from i18n keys; no raw keys visible (e.g. `nav.feed`) | Screenshots vi/en |
| T9-08 | 5 | – | grep hard-coded strings in shell code (as T8-13) | None | grep output |
| T9-09 | 6 | – | `pnpm build && pnpm lint && pnpm typecheck && pnpm test` | Exit 0 | Output |
| T9-10 | AC "Accessibility" scope | Web | Measure touch target (DevTools) for Button/inputs ≥ 44px; check each input has a label; read contrast doc | ≥ 44; labels linked; contrast AA documented with ratios | Measurements, doc excerpt |
| T9-11 | scope | Web dev | Open `/dev/ui` in dev and in a production build (`pnpm --filter web build && start`) | Shows all components and swatches in dev; 404 in production | Screenshots, status codes |
| T9-12 | scope | Light/dark | Toggle system dark mode | Tokens switch both platforms | Screenshots |
| T9-N1 **NEG** | 4 | Scratch | Break Button disabled behaviour (remove `disabled`) → `pnpm test` | Test fails | Output, revert |
| T9-N2 **NEG** | 1 | Web | Unknown route e.g. `/nope` | Not-found page inside layout (no crash/blank) | Screenshot, status 404 |
| T9-N3 **NEG** | 5 | Scratch | Delete `nav.clubs` key in en → shell | Test/typecheck fails (relies on T8-N1/N3), not silent raw key | Output, revert |
| T9-N4 **NEG** | 1 | Web 320px | Resize to 320px | No horizontal scroll or clipped nav (stretch case) | Screenshot |

## ITA-10 · M1-04 CI pipeline

| ID | AC | Preconditions | Steps | Expected | Evidence |
|---|---|---|---|---|---|
| T10-01 | 1 | Clean tree | `pnpm verify` | Runs format:check → lint → typecheck → test → build in order; exit 0 | Output tail + exit code |
| T10-02 | 1 | – | Read root `package.json` | `verify` order matches spec; mobile step is typecheck/`expo export`, documented | Script text |
| T10-03 | 2 | Docker + stack | `pnpm verify:db` | `db reset` → `test db` → types staleness check; exit 0 | Output |
| T10-04 | 3 | Docker engine | `pnpm lint:ci` | actionlint reports 0 issues | Output |
| T10-05 | 4 | After a first run | `pnpm verify` again | Turbo cache hits (`FULL TURBO` / `cache hit`), noticeably faster | Both timings (`time`) |
| T10-06 | 5 | `pnpm install` run (hook installed) | Make a commit on scratch branch, `git push` to a local bare repo (`git init --bare /tmp/r.git`) | Hook runs `pnpm verify` before push | Output |
| T10-07 | 5 | – | `SKIP_VERIFY=1 git push …` | Hook skipped, push succeeds | Output |
| T10-08 | 6 | – | Compare `docs/ci.md` against `package.json` scripts and `.github/workflows/ci.yml` | Every script/step documented matches, activation steps for GitHub present | Table of mismatches (none) |
| T10-09 | scope | – | Read `ci.yml` | Triggers push to `main` + PR; jobs `verify` (Node from `.nvmrc`, pnpm cache) and `db` (supabase start then `pnpm verify:db`); no `secrets.*` | File excerpt |
| T10-N1 **NEG** lint | 1 | Scratch | Introduce lint error → `pnpm verify` | Non-zero exit, fails at lint step | Output + exit code, revert |
| T10-N2 **NEG** type | 1 | Scratch | Introduce type error → `pnpm verify` | Non-zero, fails at typecheck | Output, revert |
| T10-N3 **NEG** test | 1 | Scratch | Break a test → `pnpm verify` | Non-zero, fails at test | Output, revert |
| T10-N4 **NEG** format | 1 | Scratch | Mis-format a file → `pnpm verify` | Non-zero at format:check | Output, revert |
| T10-N5 **NEG** pgTAP | 2 | Scratch | Break a pgTAP assertion → `pnpm verify:db` | Non-zero | Output, revert |
| T10-N6 **NEG** workflow | 3 | Scratch | Insert invalid key in `ci.yml` → `pnpm lint:ci` | Non-zero with message | Output, revert |
| T10-N7 **NEG** cache invalidation | 4 | Scratch | Change a source file, rerun `pnpm verify` | Affected task re-runs (cache miss), not stale pass | Output, revert |

All "all three" required by AC1 (lint, type, test) = T10-N1, N2, N3 (plus N4).

## ITA-11 · M1-06 Auth

Preconditions for all: ITA-7/8/9/10 merged, `pnpm db:start` + `pnpm db:reset`, web running, Mailpit reachable.
Use throw-away emails `qc+<timestamp>@example.test`.

| ID | AC | Steps | Expected | Evidence |
|---|---|---|---|---|
| T11-01 | 1 | Web sign-up (display name, email, password ≥ 8, locale) with locale en | "Check your email" state; mail appears in local Supabase mail inbox (`<MAIL>`) | Screenshot of form + inbox |
| T11-02 | 1 | Click confirmation link from Mailpit | Lands signed in on Feed placeholder | Screenshot, URL |
| T11-03 | 1 | `select display_name, locale from profiles where id=…` | Row exists with chosen display name and locale `en` (no consent rows: consents were removed from scope) | SQL result |
| T11-04 | 1 | Same flow with UI language vi | Locale prefilled `vi`; profile `vi`; email content in expected language (record) | SQL, screenshot |
| T11-07 | 3 | Sign in with correct credentials | Success → Feed | Screenshot |
| T11-08 | 3 | Wrong password (vi and en) | Translated error in each locale; no raw key / English leakage in vi | 2 screenshots |
| T11-09 | 3 | Forgot password → open Mailpit mail → reset link → set new password → sign in with new, old fails | New works, old rejected | Screenshots, Mailpit |
| T11-10 | 3 | Reset for unknown email | Same neutral message as for known email (no enumeration); no mail for unknown | Both screenshots |
| T11-11 | 3 | Resend confirmation for unconfirmed user | New mail in Mailpit; link works | Mailpit screenshot |
| T11-12 | 4 | Signed out: open `<WEB>/feed` (and one more protected route) | Redirect to sign-in with return-to param; after login returns to original route | URLs, screenshots |
| T11-13 | 4 | Signed out: landing, sign-in, sign-up, legal (Terms/Privacy), reset pages | Accessible without redirect | Status codes |
| T11-14 | 4 | Sign out, then browser Back | Protected page not shown; redirects to sign-in | Screenshot |
| T11-15 | 5 | iOS Simulator: sign-up → confirm via Mailpit deep link `badminton-social://` | App opens, signed in | Recording |
| T11-16 | 5 | Sign in, kill app, relaunch | Still signed in (secure-store) | Recording |
| T11-17 | 5 | Sign out | Returns to auth stack; relaunch stays signed out | Recording |
| T11-18 | 5 | Android emulator repeat | Same | Recording or "NOT RUN" reported |
| T11-19 | scope | Signed in with profile locale `en` on a fresh browser | UI switches to English on sign-in; switching language updates `profiles.locale` | SQL before/after |
| T11-23 | 7 | `pnpm e2e` (local stack up) | Playwright covers sign-up+confirm via Mailpit API, sign-in, sign-out, reset; all pass; documented in `docs/ci.md` | Output, report |
| T11-24 | 7 | Run `pnpm e2e` twice in a row | Repeatable (unique emails, no leftover state) | Two outputs |
| T11-25 | 8 | `pnpm verify && pnpm verify:db` | Both exit 0 | Output |
| T11-26 | 8 | `pnpm --filter web build && grep -R "service_role" apps/web/.next/static apps/mobile/dist 2>/dev/null; grep -Rl "<local service role key>" …` | No service-role key (string or JWT) in client bundles | grep output (empty) |
| T11-27 | scope | Review `docs` for rate-limit documentation and local deep-link docs | Present | Quotes |
| T11-S1 | seed | `pnpm db:reset`, then sign in on web with each seeded test account listed in README (no email confirmation step) | Every documented account signs in immediately, lands on Feed, profile shows expected name/locale | Screenshot per account, README account table |
| T11-S2 | seed | Cross-check README account table against `select email from auth.users` | Table matches DB exactly (emails, shared password); no undocumented accounts needed | SQL result |
| T11-S3 | seed | `pnpm db:reset` twice, sign in again | Accounts still work after repeated reset (idempotent seed) | Output |
| T11-M1 | mail | Trigger confirmation, forgot-password and resend mails for a new user | All three readable in local Supabase mail inbox (Mailpit/Inbucket) with working links, correct language | Inbox screenshots |
| T11-X1 | expo-go | Phone/device on same Wi-Fi as host: find LAN IP (`ipconfig getifaddr en0`), set `EXPO_PUBLIC_SUPABASE_URL=http://<LAN-IP>:54321`, `pnpm --filter mobile start`, scan QR in Expo Go | App loads in Expo Go, sign-in with a seeded account works against local Supabase over LAN | Screenshot/recording, env line (no keys). NOT RUN if no physical device (note to CTO) |
| T11-X2 | expo-go | README documents the LAN-IP/Expo Go steps; follow them verbatim | Works as written; confirmation/reset deep links behaviour documented | Doc excerpt |
| T11-X3 | expo-go | Same as T11-X1 but `localhost`/`127.0.0.1` Supabase URL on device | Fails with a clear message (documented limitation), not a hang/crash | Screenshot (NEG) |
| T11-N1 **NEG** wrong password | 3 | See T11-08; also unknown email sign-in | Generic translated error, no "user not found" distinction | Screenshots |
| T11-N2 **NEG** seeded account wrong password | 3 | Seeded account email + wrong password | Translated error, no session | Screenshot |
| T11-N9 **NEG** unlisted account | seed | Sign in with an email not in README table | Generic translated error | Screenshot |
| T11-N3 **NEG** weak password | 1 | Password of 7 chars; empty display name; malformed email | Zod errors, translated, no request sent for client-side failures | Screenshots, Network tab |
| T11-N4 **NEG** duplicate email | 1 | Sign up again with a registered email | No account enumeration leak beyond Supabase default; no second profile | SQL, screenshot |
| T11-N5 **NEG** expired/used link | 1/3 | Re-click an already used confirmation/reset link | Translated error with way to resend/re-request, no crash | Screenshot |
| T11-N6 **NEG** unauthenticated access | 4 | `curl <WEB>/feed -I` without cookie; direct REST read of `profiles` with anon key | 307/redirect; REST returns nothing | Output |
| T11-N7 **NEG** unconfirmed sign-in | 1 | Sign in before clicking confirmation link | Blocked with translated "confirm your email" message | Screenshot |
| T11-N8 **NEG** tampered return URL | 4 | `?next=https://evil.example` or `//evil.example` | Not followed (open redirect blocked), goes to Feed | URL after login |

---

## Coverage table: acceptance criteria → test IDs

| Task | AC | Summary | Test IDs |
|---|---|---|---|
| ITA-6 | 1 | clean install/build/lint/typecheck/test exit 0 | T6-01, T6-02, T6-N1, T6-N2, T6-N3 |
| ITA-6 | 2 | web serves page with `@bsn/core` value | T6-03, T6-N4 |
| ITA-6 | 3 | Metro starts, mobile renders shared value | T6-04 |
| ITA-6 | 4 | strict TS; workspace aliases | T6-05, T6-06, T6-N3 |
| ITA-6 | 5 | README prerequisites/install/run | T6-07 |
| ITA-6 | 6 | no secrets/.env committed | T6-08 |
| ITA-7 | 1 | db:start, db:reset | T7-01, T7-02, T7-03 |
| ITA-7 | 2 | db:test, allowed+denied per policy | T7-04, T7-05, T7-N1, T7-N2, T7-N3, T7-N4, T7-N6 |
| ITA-7 | 3 | signup → exactly one profile, locale | T7-06, T7-07, T7-12, T7-N7 |
| ITA-7 | 4 | db:types, typecheck, staleness check | T7-08, T7-N5 |
| ITA-7 | 5 | regions complete, source and count | T7-09 |
| ITA-7 | 6 | no secrets; README Local database | T7-10, T7-11 |
| ITA-8 | 1 | default vi, switch without reload, persist | T8-01…T8-08, T8-16, T8-N4, T8-N5 |
| ITA-8 | 2 | missing en key fails pnpm test naming key | T8-09, T8-N1, T8-N2, T8-N3 |
| ITA-8 | 3 | formatCurrencyVND, dates, tz | T8-10, T8-11, T8-12 |
| ITA-8 | 4 | no hard-coded strings | T8-13 |
| ITA-8 | 5 | build/lint/typecheck/test pass | T8-14 |
| ITA-8 | 6 | README "Adding translations" | T8-15 |
| ITA-9 | 1 | six routes, 375/1280, no h-scroll | T9-01, T9-02, T9-N2, T9-N4 |
| ITA-9 | 2 | mobile five tabs | T9-03, T9-04 |
| ITA-9 | 3 | color token change propagates | T9-05 |
| ITA-9 | 4 | component tests Button/TextInput | T9-06, T9-N1 |
| ITA-9 | 5 | labels from i18n keys | T9-07, T9-08, T9-N3 |
| ITA-9 | 6 | build/lint/typecheck/test pass | T9-09 |
| ITA-9 | scope | a11y, /dev/ui, dark mode | T9-10, T9-11, T9-12 |
| ITA-10 | 1 | verify passes; fails on lint/type/test | T10-01, T10-02, T10-N1, T10-N2, T10-N3, T10-N4 |
| ITA-10 | 2 | verify:db passes; fails on broken pgTAP | T10-03, T10-N5 |
| ITA-10 | 3 | lint:ci 0 issues | T10-04, T10-N6 |
| ITA-10 | 4 | second run cached | T10-05, T10-N7 |
| ITA-10 | 5 | pre-push hook + SKIP_VERIFY | T10-06, T10-07 |
| ITA-10 | 6 | docs/ci.md matches scripts | T10-08, T10-09 |
| ITA-11 | 1 | sign-up → local mail inbox → confirm → Feed; profile row | T11-01…T11-04, T11-M1, T11-N3, T11-N4, T11-N5, T11-N7 |
| ITA-11 | 2 | sign-up form validation / seeded accounts (consent checkboxes removed) | T11-S1, T11-S2, T11-S3, T11-N3, T11-N9 |
| ITA-11 | 3 | wrong password translated; reset flow | T11-07…T11-11, T11-N1, T11-N2 |
| ITA-11 | 4 | protected routes + return | T11-12, T11-13, T11-14, T11-N6, T11-N8 |
| ITA-11 | 5 | mobile sign-up/in/persist/out | T11-15…T11-18 |
| ITA-11 | 6 | mobile on Expo Go via LAN IP (OAuth removed) | T11-X1, T11-X2, T11-X3 |
| ITA-11 | 7 | Playwright e2e via `pnpm e2e` | T11-23, T11-24 |
| ITA-11 | 8 | verify + verify:db; no service-role key in bundles | T11-25, T11-26 |

Negative-case count per task: ITA-6: 4, ITA-7: 7, ITA-8: 5, ITA-9: 4, ITA-10: 7, ITA-11: 8 (all ≥ 2).

## Pass/fail rules
- A review PASSES only when every test ID for the task is PASS or has an explicitly accepted exception (CTO) in the comment.
- A test that cannot run (environment gap) is `NOT RUN` with reason, never silently skipped; CTO decides whether to accept.
- Any `pnpm verify` / `pnpm verify:db` failure on the commit under review is an automatic FAIL.
- Run the regression checklist (`regression-checklist.md`) in addition to the task-specific tests.
