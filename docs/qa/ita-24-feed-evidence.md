# ITA-24 Feed: QC evidence

Run date: 2026-11-28, local stack, web served from `next build` + `next start`.

## Automated

| Check                                                                        | Result                                                                     |
| ---------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `prettier --check .`, `eslint`, `tsc --noEmit` (core, i18n, ui, web, mobile) | pass                                                                       |
| unit (`vitest`): core 47, i18n 12, ui 18, web 35                             | pass (core includes `content-filter.test.ts`, `feed.test.ts`)              |
| `supabase db reset` + `supabase test db` (8 files)                           | pass, `feed.test.sql` 41/41                                                |
| `pnpm db:types` regenerated and committed                                    | done                                                                       |
| `next build` (web)                                                           | pass                                                                       |
| Playwright `feed.e2e.ts`                                                     | 2 of 3 passed (see "Not verified"); the other 19 e2e tests were not re-run |

`pnpm` could not be started in this sandbox (corepack cannot download it), so the steps above were run per package
with `npx`; `pnpm verify` / `pnpm e2e` were not run as such.

## Acceptance criteria

1. **Post with images reaches followers' feed and same-province Near me; stable pagination.** pgTAP: a followed
   player's post with an image appears in the follower's Following and Near me, not in another province's Near me;
   two pages of 10 with an insert between them have 20 distinct ids and no leak of the new row. e2e (image upload
   through the browser): see "Not verified".
2. **Like/unlike idempotent, counts right under concurrency.** pgTAP: like twice = count 1, duplicate insert hits the
   primary key (23505), unlike twice = count 0, cannot like as someone else. The count is one atomic `UPDATE` in a
   trigger. A real parallel-connection test was not written. e2e: like, reload (state kept), unlike.
3. **Report creates a `reports` row visible only to admin/moderator.** pgTAP: a user's report of a comment and the
   keyword auto-flag are invisible to another user and visible to admin. e2e: report a post, admin sees a "Post" item.
4. **Keyword filter unit tests incl. accent-less and teencode.** `content-filter.test.ts` (diacritics, accent-less,
   `d1t`, `vcllll`, `ĐM!!!`, `dkm`, multi-word, whole-word only, ordinary badminton chat not flagged, strict terms);
   pgTAP repeats six of them against the SQL function; a parity test fails if the TS and SQL term lists differ.
5. **RLS: only the author edits/deletes; deleted posts vanish from all feeds.** pgTAP: another user's UPDATE/DELETE
   changes nothing, author edit shows in the feed, delete removes the post from Following and Near me. Blocked users
   (both directions) do not see each other's posts. Moderator hide/remove is enforced by the same policy (policy
   covered by reading; hidden-post visibility has no dedicated pgTAP case, only reviews do).
6. **First page < 1 s with 1,000 seeded posts.** `seed_posts.sql` seeds 1,002 posts. `EXPLAIN ANALYZE select * from
feed_posts('following')` as player1: 3.9 ms execution. End-to-end browser timing was not measured.

## Not verified

- **Web e2e, image upload test** (`post with image reaches followers…`): fails at the composer image preview
  (`composer-images img` never appears) and then times out. Cause not established. In this sandbox a 1200×800
  canvas `toDataURL` also hangs in headless Chromium, so the in-browser resize (`resizePostImage`, canvas) is the
  prime suspect rather than the feed code, but I could not confirm it: the local Supabase gateway (Kong) hung
  afterwards and Docker Desktop could not kill the container, so no further browser runs were possible. The steps
  after the upload (near-me exclusion for another province, edit, delete, delete visible to followers) are
  therefore not exercised by e2e either; the first four are covered by pgTAP. Re-run `pnpm e2e` on a healthy stack.
- Moderator hide/remove of a post/comment in the feed UI.

## Pending manual checks (mobile, Expo Go on a device or simulator)

- **M1 Post.** Feed tab: type text, "Thêm ảnh", choose 2 photos (a 3rd selection up to 4 works, a 5th is not
  offered), Post. Expect the post at the top of "Đang theo dõi". Photos in Studio (`post-images`, `<user id>/`) are JPEG
  with longest side ≤ 1600. A photo larger than 5 MB shows the size error.
- **M2 Tabs and pagination.** Sign in as `player1@test.local`: "Đang theo dõi" shows posts of seed players 1-10 and
  your own; "Gần tôi" shows Hà Nội posts. Scroll to the end: more posts load without repeats; pull to refresh resets.
- **M3 Like, comment, reply.** Like then unlike (count follows); open comments, add a comment, reply to it (replies
  have no Reply link), delete your own comment.
- **M4 Report and filter.** Report another user's post and comment (reason list appears, "Đã gửi báo cáo"). Type
  `ca do bong da` in the composer: the review notice appears; post it; sign in as `admin@test.local` on web, `/admin/reports`
  lists the `auto-flag: cá độ` item.
- **M5 Edit/delete.** On your own post: Sửa (text changes, "đã chỉnh sửa" appears), Xóa (confirm, post disappears
  from other users' feeds).

## Notes for reviewers

- Posts are hard-deleted; the images of a deleted post are removed from storage by the client (best effort), so a
  failed request leaves an orphan file. Account deletion removes everything the user owns.
- Image-only posts are allowed. Edit changes text only (images are fixed after posting).
- The moderation queue shows the auto-flag excerpt in `details`; for user reports the moderator still cannot see the
  reported text in `/admin/reports`. Showing the target content there is a natural follow-up.
- `profiles.province_code` is not readable by users (ITA-23), so the DB uses SECURITY DEFINER helpers
  `my_province()` and `is_user_banned()`.
