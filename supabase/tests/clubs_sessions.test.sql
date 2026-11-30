begin;
select plan(60);

-- player1 = 1111 (Hà Nội), player2 = 2222 (TP.HCM), admin = 3333, seed players 5eed...01-30.
create temp table _ids (k text primary key, v uuid);
grant select, insert, update on _ids to authenticated;
create temp table _t (k text primary key, v text);
grant select, insert, update on _t to authenticated;

create function pg_temp.affected(q text) returns int language plpgsql as $$
declare n int; begin execute q; get diagnostics n = row_count; return n; end $$;
grant execute on function pg_temp.affected(text) to authenticated;

-- Give the actors known levels.
update public.profiles set skill_level = 4 where id in
  ('11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222', '33333333-3333-4333-8333-333333333333',
   '5eed0000-0000-4000-8000-000000000001', '5eed0000-0000-4000-8000-000000000003', '5eed0000-0000-4000-8000-000000000005');
insert into _ids select 'court', id from public.courts where status = 'published' limit 1;

-- ===== cost split =====
select is(public.session_cost_per_person(600000, 4), 150000, 'even split stays exact');
select is(public.session_cost_per_person(500000, 3), 167000, '166,667 rounds up to the next 1,000 VND');
select is(public.session_cost_per_person(100000, 6), 17000, '16,667 rounds up to 17,000');
select is(public.session_cost_per_person(0, 4), 0, 'free session');
select is(public.session_cost_per_person(300000, 0), 300000, 'zero players is clamped to one');

-- ===== clubs =====
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
insert into _ids select 'club', public.create_club('Tournament Smash Test', 'Weeknight doubles', '01', '005', 'approval');
insert into _ids select 'open_club', public.create_club('Open Court Club', null, '01', '005', 'public');
select is((select role from public.club_members where club_id = (select v from _ids where k = 'club') and user_id = '11111111-1111-4111-8111-111111111111'),
  'owner', 'creator becomes owner');
select throws_ok($$select public.create_club('x', null, '01', '005')$$, '23514', null, 'club name too short');
select throws_ok($$select public.leave_club((select v from _ids where k = 'club'))$$, '23514', null, 'owner cannot leave without transferring');
select is((select count(*)::int from public.list_clubs('tournament smash')), 1, 'directory search by name');

-- player2 requests to join the approval club.
select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}', true);
select is(public.join_club((select v from _ids where k = 'club')), 'pending', 'approval club puts the request on hold');
select is(public.join_club((select v from _ids where k = 'open_club')), 'active', 'public club joins immediately');
select throws_ok($$select public.review_club_member((select v from _ids where k = 'club'), '22222222-2222-4222-8222-222222222222', true)$$,
  '42501', null, 'a pending member cannot approve themselves');
select is((select count(*)::int from public.club_members where club_id = (select v from _ids where k = 'club') and user_id <> '22222222-2222-4222-8222-222222222222'),
  0, 'pending member cannot see the roster');

select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
select is((select count(*)::int from public.club_members where club_id = (select v from _ids where k = 'club') and status = 'pending'), 1, 'admins see pending requests');
select lives_ok($$select public.review_club_member((select v from _ids where k = 'club'), '22222222-2222-4222-8222-222222222222', true)$$, 'owner approves');
reset role;
select is((select count(*)::int from public.notifications where user_id = '22222222-2222-4222-8222-222222222222' and data ->> 'event' = 'club_approved'), 1, 'approval notifies the member');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
select lives_ok($$select public.set_club_member_role((select v from _ids where k = 'club'), '22222222-2222-4222-8222-222222222222', 'admin')$$, 'owner promotes to admin');

-- ===== sessions: create, edit permissions, visibility =====
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
insert into _ids select 'members_only', public.create_session(
  (select v from _ids where k = 'court'), now() + interval '3 days', now() + interval '3 days 2 hours', 3,
  (select v from _ids where k = 'club'), 'Members only', null, 3::smallint, 5::smallint, 500000, 'club');
insert into _ids select 'public_s', public.create_session(
  (select v from _ids where k = 'court'), now() + interval '4 days', now() + interval '4 days 2 hours', 2,
  null, 'Open game', null, null, null, 120000, 'public');
select throws_ok($$select public.create_session((select v from _ids where k = 'court'), now() - interval '1 hour', now() + interval '1 hour', 4)$$,
  '23514', null, 'sessions must start in the future');
select throws_ok($$select public.create_session((select v from _ids where k = 'court'), now() + interval '1 day', now() + interval '2 days', 4, null, null, null, null, null, 0, 'club')$$,
  '23514', null, 'members-only needs a club');

-- A non-member (admin account 3333) cannot see the members-only session but sees the public one.
select set_config('request.jwt.claims', '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}', true);
select is((select count(*)::int from public.play_sessions where id = (select v from _ids where k = 'members_only')), 0, 'members-only session is hidden from non-members');
select is((select count(*)::int from public.session_participants where session_id = (select v from _ids where k = 'members_only')), 0, 'its participants are hidden too');
select is((select count(*)::int from public.list_sessions() where id = (select v from _ids where k = 'members_only')), 0, 'list_sessions hides it');
select throws_ok($$select public.join_session((select v from _ids where k = 'members_only'))$$, 'P0002', null, 'non-members cannot join a hidden session');
select is((select count(*)::int from public.play_sessions where id = (select v from _ids where k = 'public_s')), 1, 'public session is visible');
select throws_ok($$select public.create_session((select v from _ids where k = 'court'), now() + interval '2 days', now() + interval '2 days 2 hours', 4, (select v from _ids where k = 'club'))$$,
  '42501', null, 'non-admins cannot create club sessions');
select is(pg_temp.affected(format('update public.play_sessions set max_slots = 10 where id = %L', (select v from _ids where k = 'public_s'))),
  0, 'only the host edits a standalone session');

-- player2 (club admin) can edit the club session; a plain member cannot.
select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}', true);
select is(pg_temp.affected(format('update public.play_sessions set notes = ''bring shuttles'' where id = %L', (select v from _ids where k = 'members_only'))),
  1, 'club admins edit club sessions');
select is(public.join_session((select v from _ids where k = 'members_only')), 'joined', 'member (level 4) joins the members-only session');

-- ===== capacity, level range, waitlist =====
select set_config('request.jwt.claims', '{"sub":"5eed0000-0000-4000-8000-000000000001","role":"authenticated"}', true);
select throws_ok($$select public.join_session((select v from _ids where k = 'members_only'))$$, 'P0002', null, 'seed player is not a member');
select is(public.join_session((select v from _ids where k = 'public_s')), 'joined', 'second slot of the public session');
select set_config('request.jwt.claims', '{"sub":"5eed0000-0000-4000-8000-000000000003","role":"authenticated"}', true);
select is(public.join_session((select v from _ids where k = 'public_s')), 'waitlist', 'full session puts the next player on the waitlist');
select is(public.join_session((select v from _ids where k = 'public_s')), 'waitlist', 'joining twice is idempotent');
select set_config('request.jwt.claims', '{"sub":"5eed0000-0000-4000-8000-000000000005","role":"authenticated"}', true);
select is(public.join_session((select v from _ids where k = 'public_s')), 'waitlist', 'second waitlisted player');

select set_config('request.jwt.claims', '{"sub":"5eed0000-0000-4000-8000-000000000001","role":"authenticated"}', true);
select lives_ok($$select public.leave_session((select v from _ids where k = 'public_s'))$$, 'a joined player cancels before the cutoff');
select is((select status from public.session_participants where session_id = (select v from _ids where k = 'public_s') and user_id = '5eed0000-0000-4000-8000-000000000003'),
  'joined', 'the oldest waitlisted player is promoted');
select is((select status from public.session_participants where session_id = (select v from _ids where k = 'public_s') and user_id = '5eed0000-0000-4000-8000-000000000005'),
  'waitlist', 'the next one keeps waiting');
select set_config('request.jwt.claims', '{"sub":"5eed0000-0000-4000-8000-000000000003","role":"authenticated"}', true);
select is((select count(*)::int from public.notifications where data ->> 'event' = 'promoted'), 1, 'promotion notifies');

-- DB-level guard: direct writes cannot overbook even as the table owner.
reset role;
select throws_ok($$update public.session_participants set status = 'joined' where session_id = (select v from _ids where k = 'public_s') and user_id = '5eed0000-0000-4000-8000-000000000005'$$,
  '23514', null, 'capacity trigger rejects an overbooking write');

-- Level range (3-5): a level 7 player is rejected, a level 4 player joins.
update public.profiles set skill_level = 7 where id = '5eed0000-0000-4000-8000-000000000005';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
insert into _ids select 'ranged', public.create_session(
  (select v from _ids where k = 'court'), now() + interval '5 days', now() + interval '5 days 2 hours', 4,
  null, 'Level 3-5', null, 3::smallint, 5::smallint, 0, 'public');
select set_config('request.jwt.claims', '{"sub":"5eed0000-0000-4000-8000-000000000005","role":"authenticated"}', true);
select throws_ok($$select public.join_session((select v from _ids where k = 'ranged'))$$, '22023', null, 'level outside the range is rejected');

-- Cutoff: a session starting in 1 hour (cutoff 120 min) cannot be left by joined players.
reset role;
insert into _ids values ('soon', gen_random_uuid());
insert into public.play_sessions (id, host_id, court_id, starts_at, ends_at, max_slots, total_cost_vnd)
values ((select v from _ids where k = 'soon'), '11111111-1111-4111-8111-111111111111', (select v from _ids where k = 'court'), now() + interval '1 hour', now() + interval '3 hours', 2, 0);
insert into public.session_participants (session_id, user_id, status)
values ((select v from _ids where k = 'soon'), '11111111-1111-4111-8111-111111111111', 'joined');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
select throws_ok($$select public.leave_session((select v from _ids where k = 'soon'))$$, '23514', null, 'cannot cancel inside the cutoff window');

-- ===== reminders =====
reset role;
select ok(public.send_session_reminders(now() + interval '2 days') >= 1, 'the 24h reminder batch sends');
select ok(exists (select 1 from public.session_reminders_sent where kind = '24h' and session_id = (select v from _ids where k = 'members_only')),
  'the members-only session was reminded');
select is((select count(*)::int from public.notifications where data ->> 'event' = 'reminder_24h' and data ->> 'session_id' = (select v::text from _ids where k = 'members_only')
           and user_id = '11111111-1111-4111-8111-111111111111'), 1, 'the joined host gets the 24h reminder');
select is(public.send_session_reminders(now() + interval '2 days'), 0, 'reminders are sent only once');

-- ===== match results =====
-- A session that already started with four joined players.
insert into _ids values ('past', gen_random_uuid());
insert into public.play_sessions (id, host_id, court_id, starts_at, ends_at, max_slots)
values ((select v from _ids where k = 'past'), '11111111-1111-4111-8111-111111111111', (select v from _ids where k = 'court'), now() - interval '2 hours', now() - interval '1 hour', 4);
insert into public.session_participants (session_id, user_id, status)
select (select v from _ids where k = 'past'), u, 'joined' from (values
  ('11111111-1111-4111-8111-111111111111'::uuid), ('22222222-2222-4222-8222-222222222222'), ('33333333-3333-4333-8333-333333333333'), ('5eed0000-0000-4000-8000-000000000001')) t (u);
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
select throws_ok($$select public.record_match((select v from _ids where k = 'past'), array['11111111-1111-4111-8111-111111111111']::uuid[], array['22222222-2222-4222-8222-222222222222']::uuid[], '[{"a":21,"b":22}]')$$,
  '22023', null, 'invalid score (21-22) is rejected');
insert into _ids select 'match', public.record_match((select v from _ids where k = 'past'),
  array['11111111-1111-4111-8111-111111111111', '33333333-3333-4333-8333-333333333333']::uuid[],
  array['22222222-2222-4222-8222-222222222222', '5eed0000-0000-4000-8000-000000000001']::uuid[],
  '[{"a":21,"b":15},{"a":19,"b":21},{"a":23,"b":21}]');
select is((select count(*)::int from public.rating_input_matches where match_id = (select v from _ids where k = 'match')), 0, 'unconfirmed results are not rating input');
select throws_ok($$select public.resolve_match((select v from _ids where k = 'match'), true)$$, '42501', null, 'the recorder cannot confirm their own result');
select set_config('request.jwt.claims', '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}', true);
select throws_ok($$select public.resolve_match((select v from _ids where k = 'match'), true)$$, '42501', null, 'a teammate of the recorder cannot confirm');
select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}', true);
select lives_ok($$select public.resolve_match((select v from _ids where k = 'match'), true)$$, 'an opponent confirms');
select is((select count(*)::int from public.rating_input_matches where match_id = (select v from _ids where k = 'match') and games_won = 1 and side = 'b'), 2, 'confirmed result feeds rating input (side b won one game)');
select is((select games_won from public.rating_input_matches where match_id = (select v from _ids where k = 'match') and user_id = '11111111-1111-4111-8111-111111111111'), 2, 'recorder side won 2 games');

-- ===== remove_club_member authorization (ITA-379 D1) =====
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
insert into _ids select 'rm_club', public.create_club('Removal Auth Club', null, '01', '005', 'approval');
select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}', true);
select public.join_club((select v from _ids where k = 'rm_club'));
select set_config('request.jwt.claims', '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}', true);
select public.join_club((select v from _ids where k = 'rm_club'));
select set_config('request.jwt.claims', '{"sub":"5eed0000-0000-4000-8000-000000000001","role":"authenticated"}', true);
select public.join_club((select v from _ids where k = 'rm_club'));
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
select public.review_club_member((select v from _ids where k = 'rm_club'), '33333333-3333-4333-8333-333333333333', true);
select public.review_club_member((select v from _ids where k = 'rm_club'), '5eed0000-0000-4000-8000-000000000001', true);
select public.set_club_member_role((select v from _ids where k = 'rm_club'), '33333333-3333-4333-8333-333333333333', 'admin');
select public.set_club_member_role((select v from _ids where k = 'rm_club'), '5eed0000-0000-4000-8000-000000000001', 'admin');
-- 2222 stays pending, 3333 and 5eed01 are admins; add a plain member 5eed03.
select set_config('request.jwt.claims', '{"sub":"5eed0000-0000-4000-8000-000000000003","role":"authenticated"}', true);
select public.join_club((select v from _ids where k = 'rm_club'));
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
select public.review_club_member((select v from _ids where k = 'rm_club'), '5eed0000-0000-4000-8000-000000000003', true);

-- outsider (not in the club) is refused and nothing is deleted
select set_config('request.jwt.claims', '{"sub":"5eed0000-0000-4000-8000-000000000005","role":"authenticated"}', true);
select throws_ok($$select public.remove_club_member((select v from _ids where k = 'rm_club'), '5eed0000-0000-4000-8000-000000000003')$$, '42501', null, 'outsider cannot remove a member');
select throws_ok($$select public.remove_club_member((select v from _ids where k = 'rm_club'), '22222222-2222-4222-8222-222222222222')$$, '42501', null, 'outsider cannot remove a pending request');
-- pending requester is refused too
select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}', true);
select throws_ok($$select public.remove_club_member((select v from _ids where k = 'rm_club'), '5eed0000-0000-4000-8000-000000000003')$$, '42501', null, 'pending member cannot remove a member');
-- plain member is refused
select set_config('request.jwt.claims', '{"sub":"5eed0000-0000-4000-8000-000000000003","role":"authenticated"}', true);
select throws_ok($$select public.remove_club_member((select v from _ids where k = 'rm_club'), '22222222-2222-4222-8222-222222222222')$$, '42501', null, 'plain member cannot remove anyone');
-- admin cannot remove another admin
select set_config('request.jwt.claims', '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}', true);
select throws_ok($$select public.remove_club_member((select v from _ids where k = 'rm_club'), '5eed0000-0000-4000-8000-000000000001')$$, '42501', null, 'admin cannot remove another admin');
reset role;
select is((select count(*)::int from public.club_members where club_id = (select v from _ids where k = 'rm_club')), 5, 'all five rows survived the refused calls');
set local role authenticated;
-- admin removes a plain member and the pending request; owner removes an admin
select set_config('request.jwt.claims', '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}', true);
select lives_ok($$select public.remove_club_member((select v from _ids where k = 'rm_club'), '5eed0000-0000-4000-8000-000000000003')$$, 'admin removes a plain member');
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
select lives_ok($$select public.remove_club_member((select v from _ids where k = 'rm_club'), '5eed0000-0000-4000-8000-000000000001')$$, 'owner removes an admin');
reset role;
select is((select count(*)::int from public.club_members where club_id = (select v from _ids where k = 'rm_club')), 3, 'two rows removed (owner, admin 3333, pending 2222 remain)');

select * from finish();
rollback;
