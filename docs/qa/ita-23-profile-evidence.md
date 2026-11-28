# ITA-23 Player profile: QC evidence

Run date: 2026-11-28, local stack (`supabase start`), web served from `next build` + `next start`.

## Automated

| Check                                                      | Result                                |
| ---------------------------------------------------------- | ------------------------------------- |
| `pnpm verify` (format, lint, typecheck, unit tests, build) | pass                                  |
| `pnpm verify:db` (reset, pgTAP, types up to date)          | pass, `player_profile.test.sql` 27/27 |
| `pnpm e2e` (Playwright, Chromium, 19 tests incl. 5 new)    | 19 passed                             |

## Acceptance criteria

1. **Onboarding (level + district required), data persists.** Web: `profile.e2e.ts` "new user is sent to onboarding…" (empty submit shows two required errors; other routes bounce to `/onboarding`; saved values reload on `/profile`). Mobile: pending manual check M1.
2. **Avatar ≤ 5 MB, ≤ 512 px, owner-only write.** Unit: `player-profile.test.ts` (`validateAvatarFile`, `fitWithin`). e2e: PDF and >5 MB rejected, a 1600×1000 PNG is stored as 512×320. DB: bucket `file_size_limit = 5242880`, mime allow-list jpeg/png/webp; pgTAP proves a user can write only under `<own id>/` and `profiles.avatar_path` must be in that folder. Mobile: pending manual check M2.
3. **No exact location; hidden fields unreadable.** pgTAP: no location-like column on `profiles`; `profiles` table exposes only `id, display_name, avatar_path, locale, role`; the `player_profiles` view returns `district_code = NULL` to others when `show_district` is false, hides the flag itself, hides members-only profiles from `anon`, and hides banned/blocked pairs. e2e repeats the district-hidden and anon checks over the REST API.
4. **Follow/unfollow; blocked users cannot view each other.** pgTAP (follow, count, unfollow, cannot follow as someone else, blocking removes the follow, both directions invisible). e2e "hidden district… follow/unfollow" and "blocked users cannot view each other's profiles".
5. **vi/en strings.** New `player` namespace in both locales; the key-parity test passes. Web onboarding/profile e2e runs in `en`, the seeded-user test in `vi`.

## Pending manual checks (mobile, Expo Go on a device or simulator)

- **M1 Onboarding.** Sign up a new account, confirm by email, sign in. Expect the "Hoàn tất hồ sơ" screen and no tabs. Tap Save with nothing chosen: two required messages. Pick a level and a district, Save: tabs appear. Kill and reopen the app: no onboarding again.
- **M2 Avatar.** Profile, "Đổi ảnh", pick a photo larger than 5 MB: error. Pick a normal photo: it appears; in Studio (`avatars` bucket) the object under `<user id>/` is a JPEG with longest side ≤ 512.
- **M3 Privacy and follow.** Open Profile, "Hồ sơ người chơi" for yourself. Sign in as `player1@test.local`, open player 2 (`/player/22222222-2222-4222-8222-222222222222`): district shows as hidden. Follow, count goes up; Unfollow, count goes down. Block: profile is no longer reachable from either side.

`expo-image-manipulator` was added to `apps/mobile` for the on-device resize; it is not exercised by any automated test.

## Notes for reviewers

- `profiles` base-table reads were narrowed (private columns revoked); other users' profiles are read through the `player_profiles` view. Existing readers (`court_reviews` embed of `display_name`, `role`, `locale`) are unaffected.
- Web onboarding gate lives in `proxy.ts` (cookie `bsn_onboarded=<user id>` caches the answer); mobile gate is in `app/_layout.tsx` via `OnboardingProvider`.
- Seed: Player One and Admin are onboarded and public, Player Two is members-only with the district hidden.
- Follow lists, followers pages and follow notifications are out of scope here.
