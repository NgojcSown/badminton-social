# QC environment notes (macOS, local only)

Checked 2026-11-28 on the shared workspace host (Darwin 27.2.0, 16 GB RAM, ~45 GB free disk).

| Tool                  | Status                         | Detail                                                                                                                                                                                                                                                |
| --------------------- | ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Node                  | OK                             | v24.22.3 (`/opt/homebrew/opt/node@24`). `npx` from the sandbox may pick Node 23.10 – check `node -v`                                                                                                                                                  |
| pnpm                  | **GAP**                        | `pnpm` shim triggers a corepack download of pnpm 12.23.0 that fails in the sandbox (`ERR` stack from corepack). Workaround: `npx pnpm@<pinned>` or `npm i -g pnpm@<pinned>` (npm registry reachable; latest 12.24.0). Pin comes from `packageManager` |
| Docker                | **GAP (blocker for DB tests)** | CLI 28.4.0 present; `docker info` / `docker ps` return `500 Internal Server Error` on `/var/run/docker.sock` (→ `~/.docker/run/docker.sock`, socket exists). Engine not usable. Needs Docker Desktop restart by someone with a GUI session            |
| Supabase CLI          | Not installed (expected)       | Comes as root devDependency in ITA-7 (`pnpm exec supabase …`); no global install, no login                                                                                                                                                            |
| psql                  | OK                             | 16.11 (Homebrew) – can query local Postgres on 54322                                                                                                                                                                                                  |
| Xcode / iOS Simulator | OK                             | Xcode 27.0, iOS 26.2 runtimes; iPhone 17 (booted), iPhone 16e, iPhone Air, iPads available                                                                                                                                                            |
| Android emulator      | **GAP**                        | Android Studio.app installed but no SDK/AVD (`~/Library/Android` missing), no `adb`/`emulator`, no system Java in PATH (`java` stub: "Unable to locate a Java Runtime"; Homebrew openjdk 23/24/25 present, bundled JBR in Android Studio)             |
| Playwright browsers   | Unknown                        | Verify at ITA-11 (`pnpm exec playwright install chromium` needs network)                                                                                                                                                                              |

Note: agent runs use a sandboxed `$HOME`; user-level tools (`~/.docker`, `~/Library/Android`) resolve under the real
user `/Users/ominext`. Check both when something "is missing".

## How QC runs things

1. Clean checkout: `git clone /Users/ominext/Documents/AI_Repo/IT_Apartment/badminton-social /tmp/qc/<task> && cd /tmp/qc/<task> && git checkout <sha>`
   (negative cases are done in this scratch copy only).
2. pnpm: `export PNPM="npx pnpm@<packageManager version>"` (or global install), then `$PNPM install --frozen-lockfile`.
3. Docker: `docker info` must pass first. If not, record the exact error, mark DB tests NOT RUN, comment to CTO.
4. Supabase: `pnpm db:start` → `pnpm exec supabase status` for URLs/keys (anon key only goes into `.env.local`; never commit, never paste the service-role key in comments). Default ports: API 54321, DB 54322, Studio 54323, Mailpit/Inbucket 54324. Stop with `pnpm db:stop` after review; use a unique `project_id` if another stack is running to avoid port clashes.
5. Mailpit: open http://127.0.0.1:54324; API for scripts: `curl -s http://127.0.0.1:54324/api/v1/messages` (Mailpit) – older CLI versions expose Inbucket at the same port with `/api/v1/mailbox/<name>`.
6. iOS Simulator: `xcrun simctl list devices available`; `xcrun simctl boot "iPhone 17"; open -a Simulator`; start Metro with `pnpm --filter mobile start`, press `i`. Screenshot: `xcrun simctl io booted screenshot <file>.png`; recording: `xcrun simctl io booted recordVideo <file>.mov`. Deep link: `xcrun simctl openurl booted "badminton-social://…"`. Language: set via simulator Settings, or reset the app with `xcrun simctl uninstall booted <bundle id>`.
7. Android: not available until an SDK/AVD is installed (see CTO comment on ITA-12). Fallback: Expo Go on a physical device is out of scope for agents.
8. Web screenshots at 375px/1280px: browser DevTools device mode, or Playwright `page.screenshot` with `viewport`.

## Expo Go over LAN (physical device)

Needs a phone with Expo Go on the same Wi-Fi as the host. Not available to agents unless the owner provides a device,
so those cases are reported NOT RUN with a note to CTO. Host LAN IP: `ipconfig getifaddr en0`. The app's Supabase URL must
be `http://<LAN-IP>:54321` (not localhost) and the macOS firewall must allow Metro (8081) and Supabase (54321).
