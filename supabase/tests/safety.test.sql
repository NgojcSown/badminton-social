begin;
select plan(35);

-- seed accounts: player1 = 1111..., player2 = 2222..., admin = 3333...
select cmp_ok((select count(*)::int from public.reports where status = 'open'), '>=', 3, 'seed has at least 3 open reports');

-- ===== create_notification =====
select is(public.create_notification('11111111-1111-4111-8111-111111111111', 'like', '22222222-2222-4222-8222-222222222222', '{}') is not null, true, 'notification created');
select is(public.create_notification('11111111-1111-4111-8111-111111111111', 'like', '11111111-1111-4111-8111-111111111111', '{}'), null, 'no self-notification');

insert into public.notification_preferences (user_id, type, enabled) values ('11111111-1111-4111-8111-111111111111', 'comment', false);
select is(public.create_notification('11111111-1111-4111-8111-111111111111', 'comment', '22222222-2222-4222-8222-222222222222', '{}'), null, 'disabled type is skipped');

insert into public.user_blocks (blocker_id, blocked_id) values ('11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222');
select is(public.create_notification('11111111-1111-4111-8111-111111111111', 'message', '22222222-2222-4222-8222-222222222222', '{}'), null, 'blocked actor is skipped');
select is(public.is_blocked_between('22222222-2222-4222-8222-222222222222', '11111111-1111-4111-8111-111111111111'), true, 'block applies both ways');

-- ===== notifications RLS =====
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
select cmp_ok((select count(*)::int from public.notifications), '>=', 3, 'owner reads own notifications');
select is((select count(*)::int from public.notifications where user_id <> '11111111-1111-4111-8111-111111111111'), 0, 'owner sees only own');
update public.notifications set read_at = now() where read_at is null;
select is((select count(*)::int from public.notifications where read_at is null), 0, 'owner can mark read');
select throws_ok($$select public.create_notification('11111111-1111-4111-8111-111111111111', 'like')$$, '42501', null, 'users cannot create notifications');
select throws_ok($$insert into public.user_blocks (blocker_id, blocked_id) values ('22222222-2222-4222-8222-222222222222', '11111111-1111-4111-8111-111111111111')$$, '42501', null, 'cannot block on behalf of someone else');

-- ===== reports: users can file, not read others, not moderate =====
insert into public.reports (reporter_id, target_type, target_id, reason) values ('11111111-1111-4111-8111-111111111111', 'user', '33333333-3333-4333-8333-333333333333', 'spam');
select is((select count(*)::int from public.reports where reporter_id <> (select auth.uid())), 0, 'user sees only own reports');
select throws_ok($$select public.moderate('dismiss', 'aaaaaaaa-0000-4000-8000-000000000001')$$, '42501', null, 'plain user cannot moderate');
select is((select count(*)::int from public.admin_actions), 0, 'plain user cannot read audit log');

-- ===== moderator actions =====
select set_config('request.jwt.claims', '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}', true);
select cmp_ok((select count(*)::int from public.reports where status = 'open'), '>=', 3, 'admin sees the queue');
select lives_ok($$select public.moderate('hide_content', 'aaaaaaaa-0000-4000-8000-000000000002', null, null, null, 'spam')$$, 'admin hides content');
select is((select status from public.moderated_content where target_id = 'bbbbbbbb-0000-4000-8000-000000000001'), 'hidden', 'content marked hidden');
select lives_ok($$select public.moderate('warn_user', 'aaaaaaaa-0000-4000-8000-000000000003', null, null, null, 'be nice')$$, 'admin warns user');
select lives_ok($$select public.moderate('ban_user', 'aaaaaaaa-0000-4000-8000-000000000001')$$, 'admin bans reported user');
select throws_ok($$select public.moderate('ban_user', null, null, null, '33333333-3333-4333-8333-333333333333')$$, '22023', null, 'admin cannot ban self');
select cmp_ok((select count(*)::int from public.admin_actions where created_at >= now() - interval '1 minute'), '>=', 3, 'every action is logged');
select cmp_ok((select count(*)::int from public.reports where status = 'actioned' and handled_at >= now() - interval '1 minute'), '>=', 3, 'reports marked actioned');

reset role;
select is((select banned_until from auth.users where id = '22222222-2222-4222-8222-222222222222'), 'infinity'::timestamptz, 'ban blocks sign-in via auth.users.banned_until');

-- ===== reporter cannot choose target_user_id (derived from the target) =====
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}', true);
insert into public.reports (reporter_id, target_type, target_id, target_user_id, reason)
  values ('22222222-2222-4222-8222-222222222222', 'post',
          'bbbbbbbb-0000-4000-8000-000000000001', '33333333-3333-4333-8333-333333333333', 'spam');
reset role;
select is((select target_user_id from public.reports where reporter_id = '22222222-2222-4222-8222-222222222222' and target_type = 'post'
            and target_id = 'bbbbbbbb-0000-4000-8000-000000000001' and reason = 'spam' order by created_at desc limit 1),
          (select author_id from public.posts where id = 'bbbbbbbb-0000-4000-8000-000000000001'),
          'target_user_id is derived from the post author, not the reporter input');

-- ===== target_user_id is derived for every report target type (ITA-397) =====
insert into public.conversations (user_a, user_b)
  select '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222'
  where not exists (select 1 from public.conversations
                    where user_a = '11111111-1111-4111-8111-111111111111' and user_b = '22222222-2222-4222-8222-222222222222');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
create temp table _rid (k text, v uuid) on commit drop;
grant all on _rid to authenticated;
insert into _rid values ('conv', public.report_conversation(
  (select id from public.conversations where user_a = '11111111-1111-4111-8111-111111111111' and user_b = '22222222-2222-4222-8222-222222222222'),
  'spam'));
insert into public.reports (reporter_id, target_type, target_id, target_user_id, reason) values
  ('11111111-1111-4111-8111-111111111111', 'user', '22222222-2222-4222-8222-222222222222', '33333333-3333-4333-8333-333333333333', 'spam');
insert into public.reports (reporter_id, target_type, target_id, target_user_id, reason)
  select '11111111-1111-4111-8111-111111111111', 'comment', id, '33333333-3333-4333-8333-333333333333', 'spam'
  from public.post_comments order by id limit 1;
insert into public.reports (reporter_id, target_type, target_id, target_user_id, reason)
  select '11111111-1111-4111-8111-111111111111', 'message', id, '33333333-3333-4333-8333-333333333333', 'spam'
  from public.messages order by id limit 1;
insert into public.reports (reporter_id, target_type, target_id, target_user_id, reason)
  select '11111111-1111-4111-8111-111111111111', 'review', id, '33333333-3333-4333-8333-333333333333', 'spam'
  from public.court_reviews order by id limit 1;
select throws_ok($$insert into public.reports (reporter_id, target_type, target_id, target_user_id, reason)
  values ('11111111-1111-4111-8111-111111111111', 'bogus', gen_random_uuid(), '33333333-3333-4333-8333-333333333333', 'spam')$$,
  null, null, 'unknown target type is rejected, not silently NULLed');
reset role;
select is((select target_user_id from public.reports where id = (select v from _rid where k = 'conv')),
          '22222222-2222-4222-8222-222222222222'::uuid, 'conversation report keeps the other participant as target_user_id');
select is((select target_user_id from public.reports where reporter_id = '11111111-1111-4111-8111-111111111111' and target_type = 'user' and reason = 'spam' and target_id = '22222222-2222-4222-8222-222222222222' order by created_at desc limit 1),
          '22222222-2222-4222-8222-222222222222'::uuid, 'user report: target is the reported user, spoofed value ignored');
select is((select r.target_user_id from public.reports r where r.target_type = 'comment' and r.reporter_id = '11111111-1111-4111-8111-111111111111' order by r.created_at desc limit 1),
          (select c.author_id from public.post_comments c order by c.id limit 1), 'comment report: derived from the comment author');
select is((select r.target_user_id from public.reports r where r.target_type = 'message' and r.reporter_id = '11111111-1111-4111-8111-111111111111' order by r.created_at desc limit 1),
          (select m.sender_id from public.messages m order by m.id limit 1), 'message report: derived from the sender');
select is((select r.target_user_id from public.reports r where r.target_type = 'review' and r.reporter_id = '11111111-1111-4111-8111-111111111111' order by r.created_at desc limit 1),
          (select v.user_id from public.court_reviews v order by v.id limit 1), 'review report: derived from the review author');
select isnt((select target_user_id from public.reports where id = (select v from _rid where k = 'conv')), null, 'conversation report target_user_id is not NULL');

-- ===== role hierarchy: player1 acts as a moderator =====
update public.profiles set role = 'moderator' where id = '11111111-1111-4111-8111-111111111111';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
select throws_ok($$select public.moderate('ban_user', null, null, null, '33333333-3333-4333-8333-333333333333')$$, '42501', null, 'moderator cannot ban an admin');
select throws_ok($$select public.moderate('unban_user', null, null, null, '33333333-3333-4333-8333-333333333333')$$, '42501', null, 'moderator cannot unban an admin');
select lives_ok($$select public.moderate('ban_user', null, null, null, '22222222-2222-4222-8222-222222222222')$$, 'moderator can ban a plain user');
select set_config('request.jwt.claims', '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}', true);
select lives_ok($$select public.moderate('ban_user', null, null, null, '11111111-1111-4111-8111-111111111111')$$, 'admin can ban a moderator');
reset role;

select * from finish();
rollback;
