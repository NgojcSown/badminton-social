# ITA-24 Feed: QC evidence

Run date: 2026-11-28, local stack, web served from `next build` + `next start`.

## Automated (re-run after QC rejection, 2026-11-28)

Run from a clean worktree of the commit plus the patch (the shared checkout had uncommitted ITA-28 work that does
not typecheck), on a healthy stack after `supabase db reset`.

| Check                                                                           | Result                                                           |
| ------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `prettier --check`, `eslint`, `tsc --noEmit` (core, i18n, ui, web, mobile)      | pass (ITA-24 files)                                              |
| unit (`vitest`): core 61, i18n 12, ui 18, web 35                                | pass                                                             |
| `supabase db reset` + `supabase test db` (10 files, 242 assertions)             | pass; `feed.test.sql` 48/48                                      |
| `node scripts/test-concurrent-likes.mjs` (26 parallel connections, then unlike) | pass: `like_count=26 rows=26`, then 0                            |
| Playwright `feed.e2e.ts` (3 tests incl. image upload, edit, delete)             | 3 passed                                                         |
| Playwright, full suite (`npx playwright test`, 24 tests)                        | 22 passed, 2 failed: `clubs-sessions.e2e.ts` (ITA-27, see below) |
| `pnpm db:types` regenerated and committed                                       | done                                                             |

`pnpm` cannot start in this sandbox (corepack cannot download it), so each step ran per package with `npx`.
Note: pgTAP assumes the seeded state; running it after the e2e suite without a reset fails unrelated tests.

## Acceptance criteria

1. **Post with images reaches followers' feed and same-province Near me; stable pagination.** pgTAP: a followed
   player's post with an image appears in the follower's Following and Near me, not in another province's Near me;
   two pages of 10 with an insert between them have 20 distinct ids and no leak of the new row. e2e uploads an image through the
   browser, checks it in the follower's Following and Near me, and not in another province's Near me.
2. **Like/unlike idempotent, counts right under concurrency.** pgTAP: like twice = count 1, duplicate insert hits the
   primary key (23505), unlike twice = count 0, cannot like as someone else. The count is one atomic `UPDATE` in a
   trigger. `scripts/test-concurrent-likes.mjs` runs 25 players plus 5 duplicate likes from one player on separate
   connections: 26 likes, 26 rows, back to 0 after parallel unlikes. e2e: like, reload (state kept), unlike.
3. **Report creates a `reports` row visible only to admin/moderator.** pgTAP: a user's report of a comment and the
   keyword auto-flag are invisible to another user and visible to admin. e2e: report a post, admin sees a "Post" item.
4. **Keyword filter unit tests incl. accent-less and teencode.** `content-filter.test.ts` (diacritics, accent-less,
   `d1t`, `vcllll`, `ĐM!!!`, `dkm`, multi-word, whole-word only, ordinary badminton chat not flagged, strict terms);
   pgTAP repeats six of them against the SQL function; a parity test fails if the TS and SQL term lists differ.
5. **RLS: only the author edits/deletes; deleted posts vanish from all feeds.** pgTAP: another user's UPDATE/DELETE
   changes nothing, author edit shows in the feed, delete removes the post from Following and Near me. Blocked users
   (both directions) do not see each other's posts. pgTAP: a moderator hide
   removes the post from other members, the author and moderators still see it; a removed comment is hidden.
6. **First page < 1 s with 1,000 seeded posts.** `seed_posts.sql` seeds 1,002 posts. `EXPLAIN ANALYZE select * from
feed_posts('following')` as player1: 3.9 ms execution. End-to-end browser timing was not measured.

## Findings from the full run

- The image-upload e2e failed earlier in the sandbox at the composer preview. `resizePostImage` now falls back to the
  original file (already validated for type and size) when the canvas step throws or stalls for 8 s, and the upload uses
  the blob's own content type. The test passes on a healthy stack. I did not establish whether the canvas step itself
  was the cause of the earlier hang (a 1200x800 canvas also hung headless Chromium in that sandbox).
- `clubs-sessions.e2e.ts` (ITA-27) fails twice, reproducibly, with and without the feed code in play: "M4 demo"
  (`toContainText`) and "club: create, request to join" (the `club-search` fill does not narrow the list, so
  `join-club` matches several clubs). Not touched here; proposed as a separate ticket for CTO.
- Showing the reported text in `/admin/reports` for user-filed reports is left as a follow-up ticket (that file has
  uncommitted changes from ITA-28 in the shared checkout).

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
