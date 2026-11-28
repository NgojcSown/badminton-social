begin;
select plan(48);

-- seed accounts: player1 = 1111... (Hà Nội), player2 = 2222... (TP.HCM), admin = 3333... (Hà Nội), seed players 5eed...
-- player1 follows seed players 1..10.
create temp table _ids (k text primary key, v uuid);
grant select, insert on _ids to authenticated;
create temp table _page (id uuid, created_at timestamptz);
grant all on _page to authenticated;

-- ===== keyword filter (with / without diacritics, teencode) =====
select is(public.content_flag_hits('Mày bị địt à'), array['địt'], 'diacritics match');
select is(public.content_flag_hits('may bi dit a'), array['địt'], 'accent-less variant matches');
select is(public.content_flag_hits('d1t nhau'), array['địt'], 'leetspeak variant matches');
select is(public.content_flag_hits('vcllll quá'), array['vcl'], 'teencode with repeated letters matches');
select is(public.content_flag_hits('Sân rộng lớn, đánh vui lắm'), '{}'::text[], 'ambiguous accent-less "lon" is not flagged for lớn');
select is(public.content_flag_hits('ĐÁNH CÁ ĐỘ bóng đá'), array['cá độ'], 'upper case spam term matches');

-- ===== posts: author, limits, province, image folder =====
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
insert into public.posts (author_id, body, images) values
  ('11111111-1111-4111-8111-111111111111', 'Hello feed',
   array['11111111-1111-4111-8111-111111111111/a.jpg', '11111111-1111-4111-8111-111111111111/b.jpg']);
select is((select province_code from public.posts where body = 'Hello feed'), '01', 'province is copied from the author profile');
select throws_ok($$insert into public.posts (author_id, body) values ('22222222-2222-4222-8222-222222222222', 'impersonate')$$, '42501', null, 'cannot post as someone else');
select throws_ok($$insert into public.posts (author_id, body) values ('11111111-1111-4111-8111-111111111111', repeat('a', 2001))$$, '23514', null, 'body over 2000 chars rejected');
select throws_ok($$insert into public.posts (author_id, body, images) values ('11111111-1111-4111-8111-111111111111', 'x', array['11111111-1111-4111-8111-111111111111/1.jpg','11111111-1111-4111-8111-111111111111/2.jpg','11111111-1111-4111-8111-111111111111/3.jpg','11111111-1111-4111-8111-111111111111/4.jpg','11111111-1111-4111-8111-111111111111/5.jpg'])$$, '23514', null, 'more than 4 images rejected');
select throws_ok($$insert into public.posts (author_id, body, images) values ('11111111-1111-4111-8111-111111111111', 'x', array['22222222-2222-4222-8222-222222222222/a.jpg'])$$, '23514', null, 'image outside own folder rejected');
select throws_ok($$insert into public.posts (author_id, body) values ('11111111-1111-4111-8111-111111111111', '   ')$$, '23514', null, 'empty post rejected');
select lives_ok($$insert into public.posts (author_id, body, images) values ('11111111-1111-4111-8111-111111111111', '', array['11111111-1111-4111-8111-111111111111/c.jpg'])$$, 'image-only post allowed');
select throws_ok($$insert into public.posts (author_id, body, province_code) values ('11111111-1111-4111-8111-111111111111', 'x', '79')$$, '42501', null, 'province_code is not writable');
insert into _ids select 'post', id from public.posts where body = 'Hello feed';

-- ===== feed tabs =====
select is((select count(*)::int from public.feed_posts('following') where id = (select v from _ids where k = 'post')), 1, 'own post appears in Following');
select cmp_ok((select count(*)::int from public.feed_posts('near', null, null, 50) where province_code = '01'), '=', 50, 'Near me lists same-province posts');
select is((select count(*)::int from public.feed_posts('near', null, null, 50) where province_code <> '01'), 0, 'Near me excludes other provinces');
select is((select count(*)::int from public.feed_posts('following', null, null, 50) where author_id not in (select followee_id from public.user_follows where follower_id = '11111111-1111-4111-8111-111111111111') and author_id <> '11111111-1111-4111-8111-111111111111'), 0, 'Following only shows followed authors and self');

-- ===== followers see a followed author's post =====
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"5eed0000-0000-4000-8000-000000000001","role":"authenticated"}', true);
insert into public.posts (author_id, body, images) values ('5eed0000-0000-4000-8000-000000000001', 'From a followed player', array['5eed0000-0000-4000-8000-000000000001/x.jpg']);
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
select is((select count(*)::int from public.feed_posts('following', null, null, 5) where body = 'From a followed player' and cardinality(images) = 1), 1, 'follower sees the post with its image in Following');
select is((select count(*)::int from public.feed_posts('near', null, null, 5) where body = 'From a followed player'), 1, 'same-province user sees it in Near me');
select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}', true);
select is((select count(*)::int from public.feed_posts('near', null, null, 50) where body = 'From a followed player'), 0, 'other-province user does not see it in Near me');

-- ===== cursor pagination is stable under new inserts =====
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
insert into _page select id, created_at from public.feed_posts('near', null, null, 10);
reset role;
insert into public.posts (author_id, body, created_at) values ('5eed0000-0000-4000-8000-000000000003', 'inserted between pages', now() + interval '1 minute');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
insert into _page select id, created_at from public.feed_posts('near', (select created_at from _page order by created_at, id limit 1), (select id from _page order by created_at, id limit 1), 10);
select is((select count(distinct id)::int from _page), 20, 'two pages, no duplicates and no skipped rows after a concurrent insert');
select is((select count(*)::int from _page where id in (select id from public.posts where body = 'inserted between pages')), 0, 'the new post does not leak into page 2');

-- ===== likes: idempotent, counted by the database =====
select is(public.set_post_like((select v from _ids where k = 'post'), true), 1, 'like -> count 1');
select is(public.set_post_like((select v from _ids where k = 'post'), true), 1, 'liking twice is idempotent');
select throws_ok($$insert into public.post_likes (post_id, user_id) select v, '11111111-1111-4111-8111-111111111111' from _ids where k = 'post'$$, '23505', null, 'primary key rejects a duplicate like');
select is((select liked_by_me from public.feed_posts('following', null, null, 50) where id = (select v from _ids where k = 'post')), true, 'feed reports liked_by_me');
select throws_ok($$insert into public.post_likes (post_id, user_id) select v, '22222222-2222-4222-8222-222222222222' from _ids where k = 'post'$$, '42501', null, 'cannot like as someone else');
select is(public.set_post_like((select v from _ids where k = 'post'), false), 0, 'unlike -> count 0');
select is(public.set_post_like((select v from _ids where k = 'post'), false), 0, 'unliking twice is idempotent');

-- ===== comments: one level =====
insert into public.post_comments (post_id, author_id, body) select v, '11111111-1111-4111-8111-111111111111', 'top' from _ids where k = 'post';
insert into _ids select 'top', id from public.post_comments where body = 'top';
select lives_ok($$insert into public.post_comments (post_id, author_id, parent_id, body) select p.v, '11111111-1111-4111-8111-111111111111', t.v, 'reply' from _ids p, _ids t where p.k = 'post' and t.k = 'top'$$, 'reply to a top-level comment');
insert into _ids select 'reply', id from public.post_comments where body = 'reply';
select throws_ok($$insert into public.post_comments (post_id, author_id, parent_id, body) select p.v, '11111111-1111-4111-8111-111111111111', r.v, 'nested' from _ids p, _ids r where p.k = 'post' and r.k = 'reply'$$, '23514', null, 'reply to a reply is rejected');
select is((select comment_count from public.posts where id = (select v from _ids where k = 'post')), 2, 'comment_count follows inserts');

-- ===== RLS: only the author edits / deletes =====
select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}', true);
select is((select count(*)::int from public.posts where id = (select v from _ids where k = 'post')), 1, 'another member can read the post');
update public.posts set body = 'hacked' where id = (select v from _ids where k = 'post');
delete from public.posts where id = (select v from _ids where k = 'post');
reset role;
select is((select body from public.posts where id = (select v from _ids where k = 'post')), 'Hello feed', 'non-author cannot edit or delete');

-- ===== blocked users hide each other's content =====
insert into public.user_blocks (blocker_id, blocked_id) values ('22222222-2222-4222-8222-222222222222', '11111111-1111-4111-8111-111111111111');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}', true);
select is((select count(*)::int from public.posts where author_id = '11111111-1111-4111-8111-111111111111'), 0, 'blocker no longer sees the blocked author''s posts');
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
select is((select count(*)::int from public.posts where author_id = '22222222-2222-4222-8222-222222222222'), 0, 'blocked user does not see the blocker''s posts either');
reset role;
delete from public.user_blocks;

-- ===== author edits, then deletes: gone from every feed =====
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
update public.posts set body = 'Edited' where id = (select v from _ids where k = 'post');
select is((select body from public.feed_posts('following', null, null, 50) where id = (select v from _ids where k = 'post')), 'Edited', 'author edit shows in the feed');
delete from public.posts where id = (select v from _ids where k = 'post');
select is((select count(*)::int from public.feed_posts('following', null, null, 50) where id = (select v from _ids where k = 'post')) + (select count(*)::int from public.feed_posts('near', null, null, 50) where id = (select v from _ids where k = 'post')), 0, 'deleted post is gone from both feeds');
reset role;

-- ===== reports + auto flag land in `reports`, visible to moderators only =====
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}', true);
insert into public.posts (author_id, body) values ('22222222-2222-4222-8222-222222222222', 'Kèo cá độ bóng đá, inbox nhé');
insert into _ids select 'spam', id from public.posts where body like 'Kèo cá độ%';
insert into public.reports (reporter_id, target_type, target_id, target_user_id, reason) select '22222222-2222-4222-8222-222222222222', 'comment', v, '11111111-1111-4111-8111-111111111111', 'harassment' from _ids where k = 'top';
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
select is((select count(*)::int from public.reports where target_id in (select v from _ids where k in ('spam', 'top'))), 0, 'regular users cannot read the auto-flag or other people''s reports');
select set_config('request.jwt.claims', '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}', true);
select is((select count(*)::int from public.reports where target_id in (select v from _ids where k in ('spam', 'top'))), 2, 'admin sees the keyword auto-flag and the user report');
reset role;

-- ===== moderator hide / remove takes the content out of the feed =====
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
select is((select count(*)::int from public.posts where id = (select v from _ids where k = 'spam')), 1, 'before moderation another member sees the post');
select set_config('request.jwt.claims', '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}', true);
select lives_ok($$select public.moderate('hide_content', null, 'post', (select v from _ids where k = 'spam'))$$, 'admin hides the post');
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
select is((select count(*)::int from public.posts where id = (select v from _ids where k = 'spam')), 0, 'hidden post disappears for other members');
select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}', true);
select is((select count(*)::int from public.feed_posts('following', null, null, 50) where id = (select v from _ids where k = 'spam')), 1, 'the author still sees their hidden post');
select set_config('request.jwt.claims', '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}', true);
select is((select count(*)::int from public.posts where id = (select v from _ids where k = 'spam')), 1, 'moderators still see it');
select lives_ok($$select public.moderate('remove_content', null, 'comment', (select v from _ids where k = 'top'))$$, 'admin removes the comment');
select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}', true);
select is((select count(*)::int from public.post_comments where id = (select v from _ids where k = 'top')), 0, 'removed comment is hidden from other members');
reset role;

select * from finish();
rollback;
