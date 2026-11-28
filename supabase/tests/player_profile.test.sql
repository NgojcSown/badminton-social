begin;
select plan(27);

-- seed accounts: player1 = 1111... (public, district shown), player2 = 2222... (members-only, district hidden), admin = 3333...
select is((select count(*)::int from information_schema.columns
           where table_schema = 'public' and table_name = 'profiles'
             and column_name ~* '(^lat|lng|lon|geo|location|point|address)'), 0,
  'profiles has no exact-location column');

select is((select file_size_limit from storage.buckets where id = 'avatars'), 5242880::bigint, 'avatars bucket limited to 5 MB');
select is((select allowed_mime_types from storage.buckets where id = 'avatars'), array['image/jpeg','image/png','image/webp'], 'avatars bucket accepts images only');

-- ===== anon =====
set local role anon;
select throws_ok($$select * from public.profiles$$, '42501', null, 'anon cannot read the profiles table');
select is((select count(*)::int from public.player_profiles where id = '11111111-1111-4111-8111-111111111111'), 1, 'anon sees a public profile');
select is((select count(*)::int from public.player_profiles where id = '22222222-2222-4222-8222-222222222222'), 0, 'anon cannot see a members-only profile');

-- ===== player1 viewing player2 =====
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);

select is((select count(*)::int from public.player_profiles where id = '22222222-2222-4222-8222-222222222222'), 1, 'member sees a members-only profile');
select is((select district_code from public.player_profiles where id = '22222222-2222-4222-8222-222222222222'), null, 'hidden district is NULL for others');
select is((select show_district from public.player_profiles where id = '22222222-2222-4222-8222-222222222222'), null, 'privacy flag itself is not exposed to others');
select is((select district_code from public.player_profiles where id = '11111111-1111-4111-8111-111111111111'), '005', 'owner sees own district');
select throws_ok($$select skill_level from public.profiles$$, '42501', null, 'private columns are not readable from the table');
select throws_ok($$select district_code from public.profiles$$, '42501', null, 'district is not readable from the table');
select lives_ok($$select id, display_name, avatar_path, locale, role from public.profiles$$, 'public columns stay readable (reviews embed display_name)');

-- owner edits
update public.profiles set skill_level = 5, play_style = 'singles', bio = 'hi' where id = '11111111-1111-4111-8111-111111111111';
select is((select skill_level::int from public.player_profiles where is_self), 5, 'owner updates own profile');
select throws_ok($$update public.profiles set skill_level = 9 where id = '11111111-1111-4111-8111-111111111111'$$, '23514', null, 'level outside 1-7 rejected');
select throws_ok($$update public.profiles set avatar_path = '22222222-2222-4222-8222-222222222222/x.jpg' where id = '11111111-1111-4111-8111-111111111111'$$, '23514', null, 'avatar_path must be in own folder');
select throws_ok($$update public.profiles set banned_at = null where id = '11111111-1111-4111-8111-111111111111'$$, '42501', null, 'owner cannot touch banned_at');

-- ===== avatars storage =====
select lives_ok($$insert into storage.objects (bucket_id, name, owner_id) values ('avatars', '11111111-1111-4111-8111-111111111111/a.jpg', '11111111-1111-4111-8111-111111111111')$$, 'owner can write into own avatar folder');
select throws_ok($$insert into storage.objects (bucket_id, name, owner_id) values ('avatars', '22222222-2222-4222-8222-222222222222/a.jpg', '11111111-1111-4111-8111-111111111111')$$, '42501', null, 'cannot write into another user''s avatar folder');
select throws_ok($$insert into storage.objects (bucket_id, name, owner_id) values ('avatars', 'loose.jpg', '11111111-1111-4111-8111-111111111111')$$, '42501', null, 'cannot write outside a user folder');

-- ===== follows =====
insert into public.user_follows (follower_id, followee_id) values ('11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222');
select is((select is_following from public.player_profiles where id = '22222222-2222-4222-8222-222222222222'), true, 'follow works');
select is((select follower_count from public.player_profiles where id = '22222222-2222-4222-8222-222222222222'), 1, 'follower count reflects it');
select throws_ok($$insert into public.user_follows (follower_id, followee_id) values ('22222222-2222-4222-8222-222222222222', '11111111-1111-4111-8111-111111111111')$$, '42501', null, 'cannot follow on behalf of someone else');
delete from public.user_follows where follower_id = '11111111-1111-4111-8111-111111111111';
select is((select follower_count from public.player_profiles where id = '22222222-2222-4222-8222-222222222222'), 0, 'unfollow works');
insert into public.user_follows (follower_id, followee_id) values ('11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222');

-- ===== blocking =====
insert into public.user_blocks (blocker_id, blocked_id) values ('11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222');
select is((select count(*)::int from public.user_follows), 0, 'blocking removes the follow');
select is((select count(*)::int from public.player_profiles where id = '22222222-2222-4222-8222-222222222222'), 0, 'blocker cannot see the blocked profile');
select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}', true);
select is((select count(*)::int from public.player_profiles where id = '11111111-1111-4111-8111-111111111111'), 0, 'blocked user cannot see the blocker profile');

select * from finish();
rollback;
