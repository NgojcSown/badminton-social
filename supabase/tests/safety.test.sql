begin;
select plan(23);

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

select * from finish();
rollback;
