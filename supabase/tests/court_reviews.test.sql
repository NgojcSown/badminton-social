begin;
select plan(28);

-- seed accounts: player1 = 1111..., player2 = 2222..., admin = 3333...
create temp table _c as select id from public.courts c where status = 'published' and not exists (select 1 from public.court_reviews r where r.court_id = c.id) order by name offset 5 limit 1;
grant select on _c to authenticated, anon;
insert into public.courts (id, name, address, province_code, district_code, lat, lng, status)
values ('c0000000-0000-4000-8000-0000000000d1', 'Draft For Reviews', '1 St', '01', '005', 21.03, 105.79, 'draft');

-- ===== reviews: one per user per court, aggregate =====
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
select lives_ok($$insert into public.court_reviews (court_id, user_id, rating, body) select id, '11111111-1111-4111-8111-111111111111', 5, 'great' from _c$$, 'user reviews a court');
select throws_ok($$insert into public.court_reviews (court_id, user_id, rating) select id, '11111111-1111-4111-8111-111111111111', 4 from _c$$, '23505', null, 'second review by same user for same court is rejected');
select throws_ok($$insert into public.court_reviews (court_id, user_id, rating) select id, '11111111-1111-4111-8111-111111111111', 6 from _c$$, '23514', null, 'rating above 5 rejected');
select throws_ok($$insert into public.court_reviews (court_id, user_id, rating, photos) values ('c0000000-0000-4000-8000-0000000000d1', '11111111-1111-4111-8111-111111111111', 3, '{}')$$, '42501', null, 'cannot review a draft court');
select throws_ok($$insert into public.court_reviews (court_id, user_id, rating, photos) select id, '11111111-1111-4111-8111-111111111111', 3, array['a','b','c','d'] from _c$$, '23514', null, 'more than 3 photos rejected');
select throws_ok($$insert into public.court_reviews (court_id, user_id, rating) select id, '22222222-2222-4222-8222-222222222222', 3 from _c$$, '42501', null, 'cannot review as someone else');

reset role;
select is((select rating_count from public.courts where id = (select id from _c)), 1, 'rating_count is 1');
select is((select rating_avg from public.courts where id = (select id from _c)), 5.00, 'rating_avg is 5.00');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}', true);
select lives_ok($$insert into public.court_reviews (court_id, user_id, rating) select id, '22222222-2222-4222-8222-222222222222', 2 from _c$$, 'second user reviews');
reset role;
select is((select rating_avg from public.courts where id = (select id from _c)), 3.50, 'average of 5 and 2 is 3.50');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}', true);
update public.court_reviews set rating = 4 where court_id = (select id from _c) and user_id = '22222222-2222-4222-8222-222222222222';
reset role;
select is((select rating_avg from public.courts where id = (select id from _c)), 4.50, 'editing a review updates the average');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
update public.court_reviews set rating = 1 where user_id = '22222222-2222-4222-8222-222222222222';
reset role;
select is((select rating from public.court_reviews where user_id = '22222222-2222-4222-8222-222222222222' and court_id = (select id from _c)), 4::smallint, 'cannot edit another user''s review');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
delete from public.court_reviews where court_id = (select id from _c) and user_id = '11111111-1111-4111-8111-111111111111';
reset role;
select is((select rating_count from public.courts where id = (select id from _c)), 1, 'deleting a review updates the count');
select is((select rating_avg from public.courts where id = (select id from _c)), 4.00, 'deleting a review updates the average');

-- ===== moderation hides a review =====
insert into public.moderated_content (target_type, target_id, status)
select 'review', id, 'hidden' from public.court_reviews where user_id = '22222222-2222-4222-8222-222222222222' and court_id = (select id from _c);
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
select is((select count(*)::int from public.court_reviews where court_id = (select id from _c)), 0, 'hidden review is not visible to others');
select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}', true);
select is((select count(*)::int from public.court_reviews where court_id = (select id from _c)), 1, 'author still sees own hidden review');
reset role;

-- ===== submissions =====
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
select lives_ok($$insert into public.court_submissions (submitter_id, name, address, province_code, district_code, lat, lng) values ('11111111-1111-4111-8111-111111111111', 'Suggested', '2 St', '01', '005', 21.01, 105.80)$$, 'user suggests a court');
select throws_ok($$insert into public.court_submissions (submitter_id, name, address, province_code, district_code, status) values ('11111111-1111-4111-8111-111111111111', 'X', 'Y', '01', '005', 'approved')$$, '42501', null, 'user cannot self-approve');

select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}', true);
select is((select count(*)::int from public.court_submissions), 0, 'other users cannot see submissions');
select throws_ok($$select public.review_court_submission('dddddddd-0000-4000-8000-000000000001', true)$$, '42501', null, 'non-admin cannot approve');

reset role;
set local role anon;
select throws_ok($$select count(*) from public.court_submissions$$, '42501', null, 'anon cannot read submissions');

reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}', true);
select cmp_ok((select count(*)::int from public.court_submissions), '>=', 2, 'admin sees pending submissions');
select isnt((select public.review_court_submission('dddddddd-0000-4000-8000-000000000001', true)), null, 'admin approves: a draft court is created');
select lives_ok($$select public.review_court_submission((select id from public.court_submissions where name = 'Suggested'), false, '  duplicate of another court  ')$$, 'admin rejects a suggestion with a reason');
select is((select reject_reason from public.court_submissions where name = 'Suggested'), 'duplicate of another court', 'rejection reason is stored trimmed');

-- ===== reporting a review (ITA-67 regression) =====
reset role;
create temp table _rv as select id, user_id from public.court_reviews where user_id = '11111111-1111-4111-8111-111111111111' limit 1;
grant select on _rv to authenticated;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}', true);
select lives_ok($$insert into public.reports (reporter_id, target_type, target_id, target_user_id, reason)
  select '22222222-2222-4222-8222-222222222222', 'review', id, user_id, 'spam' from _rv$$, 'user reports a court review');
select throws_ok($$insert into public.reports (reporter_id, target_type, target_id, reason) values ('22222222-2222-4222-8222-222222222222', 'bogus', gen_random_uuid(), 'spam')$$, '23514', null, 'unknown report target still rejected');
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}', true);
select is((select count(*)::int from public.reports where target_type = 'review' and status = 'open'), 1, 'review report is open in the moderation queue');

select * from finish();
rollback;
