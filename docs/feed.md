# Feed (R1/M3, ITA-24)

Posts (text ≤ 2000 chars + up to 4 images), 1-level comments, likes, reports, keyword flagging.
Web: `/feed` (`components/feed/*`). Mobile: Feed tab (`components/feed/*`). Shared API: `packages/core/src/feed.ts`.

## Data model (`supabase/migrations/*_feed.sql`)

- `posts(author_id, body, images[], province_code, like_count, comment_count, …)`. `province_code` is copied from the
  author's profile by a trigger (clients cannot set it); "Near me" = same province as the viewer. Images must live in the
  author's folder of the public `post-images` bucket (5 MB, jpeg/png/webp; the clients resize to ≤ 1600 px JPEG).
  A post needs text or at least one image.
- `post_comments(post_id, author_id, parent_id, body ≤ 1000)`. A trigger rejects a reply to a reply or to a comment
  of another post. The post's author can delete any comment under their post.
- `post_likes(post_id, user_id)`, primary key = idempotency. `like_count`/`comment_count` are maintained by triggers
  (one atomic `UPDATE`, so concurrent likes add up). `set_post_like(post, liked)` is the idempotent like/unlike RPC.
- Notifications: likes and comments call `create_notification` (self, blocked pairs and disabled types are skipped).

## Visibility (RLS)

Authors always see their own rows. Everyone else does not see a post/comment that is hidden or removed by a moderator,
whose author is banned, or whose author is blocked by/has blocked the viewer. Moderators see everything. Only the
author can update (body, images) or delete a post; hard delete, so deleted posts leave every feed (and comments/likes
cascade). Deleting a post from the clients also removes its files from storage (best effort).

## Feed query

`feed_posts(p_tab, p_before_at, p_before_id, p_limit)` (runs as the caller, so RLS applies): tabs `following` (own
posts + people you follow) and `near`. Keyset pagination on `(created_at desc, id desc)`: the cursor is the last
row's pair, so inserts/deletes between pages never duplicate or skip rows. Keep the cursor timestamp as the raw
string (a JS `Date` truncates microseconds). Page size 20, max 50.

Performance (local, 1,002 seeded posts): first page `feed_posts('following')` ≈ 4 ms in the database (`EXPLAIN ANALYZE`),
well under the 1 s target; indexes: `(created_at, id)`, `(province_code, created_at, id)`, `(author_id, created_at, id)`.

## Reporting and the keyword filter

- Report post/comment: `reportPost` / `reportComment` insert into `reports` (reasons: spam, harassment, inappropriate,
  other). Reporters read their own, moderators/admins read all, nobody else (pgTAP).
- Keyword filter flags, it never blocks: `content_flag_hits(text)` (term table `content_flag_terms`, no access for
  users) runs from `AFTER INSERT/UPDATE` triggers and opens an `open` report with `reporter_id = null`,
  reason `spam`/`inappropriate` and details `auto-flag: <terms> | <text excerpt>`, shown in `/admin/reports`.
  Matching: lower-case, strip diacritics (precomposed + combining, `đ→d`), split on punctuation, undo leetspeak in
  mixed letter/digit tokens (`d1t`), collapse repeats (`vclllll`), whole-word match. Terms that become ordinary
  words once accents are gone (`lồn`/`lớn`, `đéo`/`đeo`) are `strict`: only matched with their diacritics.
  `packages/core/src/content-filter.ts` mirrors the SQL for the "may be reviewed" hint in the composer; a unit test
  fails when the two term lists differ. To add a term: add it to both lists (new migration for the DB side).

## Seed (`supabase/seed_posts.sql`, run by `db reset`)

30 extra players (`seed1..30@test.local`, odd = Hà Nội, even = TP.HCM, password `Password123!`), 1,000 posts over 30
days, `player1` follows seed players 1-10, plus the post/comment that the 3 seeded moderation reports refer to.

## Tests

pgTAP `supabase/tests/feed.test.sql`; unit `content-filter.test.ts`, `feed.test.ts`; e2e `apps/web/e2e/feed.e2e.ts`.
