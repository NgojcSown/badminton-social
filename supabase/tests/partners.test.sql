begin;
select plan(31);

-- player1 = 1111... (Hà Nội), player2 = 2222... (TP.HCM), seed players 5eed...01-30 (odd = Hà Nội).
create temp table _ids (k text primary key, v uuid);
grant select, insert on _ids to authenticated;

-- ===== location is snapped and never readable =====
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
select lives_ok($$select public.set_home_location(21.03371, 105.79019)$$, 'set_home_location accepts a point');
reset role;
select is((select extensions.st_x(home_point::extensions.geometry)::numeric || ',' || extensions.st_y(home_point::extensions.geometry)::numeric
           from public.partner_locations where user_id = '11111111-1111-4111-8111-111111111111'),
  '105.79,21.03', 'the stored point is snapped to 0.01 degrees');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
select throws_ok($$select * from public.partner_locations$$, '42501', null, 'partner_locations is not readable by clients');
select throws_ok($$select public.set_home_location(51.5, -0.12)$$, '22023', null, 'locations outside Viet Nam are rejected');
select is(public.has_home_location(), true, 'has_home_location reports true without leaking the point');
select is((select count(*)::int from pg_proc p, unnest(p.proargnames) n
           where p.proname = 'search_partners' and n ~* '(^lat|lng|lon|geo|location|point|coord)'), 0,
  'search_partners exposes no coordinate columns');

-- ===== search =====
select ok((select count(*) from public.search_partners(30)) > 0, 'search finds nearby players');
select is((select count(*)::int from public.search_partners(30) where id = '11111111-1111-4111-8111-111111111111'), 0, 'search excludes the caller');
select is((select count(*)::int from public.search_partners(30) where id = '22222222-2222-4222-8222-222222222222'), 0, 'a player ~1,100 km away is outside the radius');
select ok((select min(distance_km) from public.search_partners(30)) >= 1, 'distance is a whole number of km, at least 1');
select ok((select bool_and(a.distance_km <= b.distance_km)
           from (select distance_km, row_number() over () r from public.search_partners(30, null, null, null, null, null, null, false, 50)) a
           join (select distance_km, row_number() over () r from public.search_partners(30, null, null, null, null, null, null, false, 50)) b on b.r = a.r + 1),
  'results are sorted by distance');
select is((select count(*)::int from public.search_partners(30, 5::smallint, 7::smallint) where skill_level not between 5 and 7), 0, 'level range filter');
select ok((select count(*) from public.search_partners(30, 5::smallint, 7::smallint)) > 0, 'level range filter matches someone');
select is((select count(*)::int from public.search_partners(30, null, null, 'singles') where play_style <> 'singles'), 0, 'play style filter');
select ok((select count(*) from public.search_partners(30, null, null, null, 2::smallint, '18:00', '20:00')) > 0
          and (select bool_and(overlap_slots > 0) from public.search_partners(30, null, null, null, 2::smallint, '18:00', '20:00')),
  'availability window returns only users with an overlapping slot');
select is((select count(*)::int from public.search_partners(30, null, null, null, 1::smallint, '18:00', '20:00')), 0, 'nobody is free on Monday');

-- ===== hidden users never appear =====
insert into _ids select 'a', id from public.search_partners(30, null, null, null, null, null, null, false, 50) order by distance_km, id limit 1;
insert into _ids select 'b', id from public.search_partners(30, null, null, null, null, null, null, false, 50) where id <> (select v from _ids where k = 'a') limit 1;
insert into _ids select 'c', id from public.search_partners(30, null, null, null, null, null, null, false, 50) where id not in (select v from _ids) limit 1;
insert into _ids select 'd', id from public.search_partners(30, null, null, null, null, null, null, false, 50) where id not in (select v from _ids) limit 1;
insert into public.user_blocks (blocker_id, blocked_id) select '11111111-1111-4111-8111-111111111111', v from _ids where k = 'a';
select is((select count(*)::int from public.search_partners(30, null, null, null, null, null, null, false, 50) where id = (select v from _ids where k = 'a')), 0, 'someone I blocked is excluded');
reset role;
insert into public.user_blocks (blocker_id, blocked_id) select v, '11111111-1111-4111-8111-111111111111' from _ids where k = 'b';
update public.profiles set banned_at = now() where id = (select v from _ids where k = 'c');
update public.profiles set discoverable = false where id = (select v from _ids where k = 'd');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
select is((select count(*)::int from public.search_partners(30, null, null, null, null, null, null, false, 50) where id = (select v from _ids where k = 'b')), 0, 'someone who blocked me is excluded');
select is((select count(*)::int from public.search_partners(30, null, null, null, null, null, null, false, 50) where id = (select v from _ids where k = 'c')), 0, 'banned users are excluded');
select is((select count(*)::int from public.search_partners(30, null, null, null, null, null, null, false, 50) where id = (select v from _ids where k = 'd')), 0, 'non-discoverable users are excluded');

-- ===== own opt-out switch is readable (ITA-150) =====
select is(public.get_my_discoverable(), true, 'get_my_discoverable returns the stored default');
update public.profiles set discoverable = false where id = '11111111-1111-4111-8111-111111111111';
select is(public.get_my_discoverable(), false, 'get_my_discoverable reflects an opt-out saved by the client');
update public.profiles set discoverable = true where id = '11111111-1111-4111-8111-111111111111';
select throws_ok($$select discoverable from public.profiles where id <> '11111111-1111-4111-8111-111111111111'$$,
  '42501', null, 'other users'' discoverable flag stays unreadable');

-- ===== invites: state machine =====
insert into _ids select 'target', id from public.search_partners(30, null, null, null, null, null, null, false, 50) where id not in (select v from _ids) limit 1;
insert into public.play_invites (sender_id, recipient_id, message)
  select '11111111-1111-4111-8111-111111111111', v, 'game?' from _ids where k = 'target';
insert into _ids select 'invite', id from public.play_invites where message = 'game?';
select throws_ok($$insert into public.play_invites (sender_id, recipient_id) select '11111111-1111-4111-8111-111111111111', v from _ids where k = 'target'$$,
  '23505', null, 'only one pending invite per pair');
select throws_ok($$insert into public.play_invites (sender_id, recipient_id) values ('22222222-2222-4222-8222-222222222222', '33333333-3333-4333-8333-333333333333')$$,
  '42501', null, 'cannot send an invite as someone else');
select throws_ok($$update public.play_invites set status = 'accepted' where message = 'game?'$$, '42501', null, 'the sender cannot accept their own invite');

select set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', (select v from _ids where k = 'target')), true);
select lives_ok($$update public.play_invites set status = 'accepted' where message = 'game?'$$, 'the recipient can accept');
select throws_ok($$update public.play_invites set status = 'declined' where message = 'game?'$$, '23514', null, 'a finished invite cannot change again');

reset role;
select is((select count(*)::int from public.notifications where user_id = (select v from _ids where k = 'target') and type = 'invite' and data ->> 'event' = 'received'), 1, 'recipient is notified');
set local role authenticated;

-- ===== rate limit: 20 per rolling day =====
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
-- fill the day up to 20 (as the table owner so the loop can read profiles; the limit trigger still fires)
reset role;
do $$
declare r uuid;
begin
  for r in
    select p.id from public.profiles p
    where p.id::text like '5eed0000-%' and p.discoverable and p.banned_at is null
      and not exists (select 1 from public.user_blocks b where (b.blocker_id = p.id or b.blocked_id = p.id))
      and not exists (select 1 from public.play_invites i where i.sender_id = '11111111-1111-4111-8111-111111111111' and i.recipient_id = p.id)
      and p.id <> '5eed0000-0000-4000-8000-000000000030'
  loop
    exit when (select count(*) from public.play_invites where sender_id = '11111111-1111-4111-8111-111111111111') >= 20;
    insert into public.play_invites (sender_id, recipient_id) values ('11111111-1111-4111-8111-111111111111', r);
  end loop;
end $$;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
select is((select count(*)::int from public.play_invites where sender_id = '11111111-1111-4111-8111-111111111111' and created_at > now() - interval '24 hours'), 20, 'sender is at 20 invites today');
select throws_ok($$insert into public.play_invites (sender_id, recipient_id) values ('11111111-1111-4111-8111-111111111111', '5eed0000-0000-4000-8000-000000000030')$$,
  'P0429', null, 'the 21st invite in a day is rejected');

select * from finish();
rollback;
