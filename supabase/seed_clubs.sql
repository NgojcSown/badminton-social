-- Clubs and play sessions seed (ITA-27). player1 (1111...) owns "Cầu Giấy Smash" (approval) and plays in
-- upcoming sessions; the seed players fill a club roster; one past session has a confirmed and a pending result.

insert into public.clubs (id, name, description, province_code, district_code, join_policy, created_by) values
  ('c1ab0000-0000-4000-8000-000000000001', 'Cầu Giấy Smash', 'Đánh đôi tối thứ 3 và thứ 5, trình 3-5.', '01', '005', 'approval', '11111111-1111-4111-8111-111111111111'),
  ('c1ab0000-0000-4000-8000-000000000002', 'Sài Gòn Shuttle', 'Open club for weekend games in HCMC.', '79', '765', 'public', '22222222-2222-4222-8222-222222222222')
on conflict do nothing;

insert into public.club_members (club_id, user_id, role, status) values
  ('c1ab0000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'owner', 'active'),
  ('c1ab0000-0000-4000-8000-000000000002', '22222222-2222-4222-8222-222222222222', 'owner', 'active')
on conflict do nothing;

-- Hà Nội seed players (odd ids) join the first club: 8 active, 1 admin, 2 pending requests.
insert into public.club_members (club_id, user_id, role, status)
select 'c1ab0000-0000-4000-8000-000000000001', p.id,
  case when n = 1 then 'admin' else 'member' end,
  case when n > 8 then 'pending' else 'active' end
from (select id, row_number() over (order by id) as n from public.profiles where id::text like '5eed0000-%' and province_code = '01') p
where n <= 10
on conflict do nothing;
insert into public.club_members (club_id, user_id, status)
select 'c1ab0000-0000-4000-8000-000000000002', id, 'active'
from public.profiles where id::text like '5eed0000-%' and province_code = '79' limit 6
on conflict do nothing;

-- Upcoming sessions (relative to when the seed runs). Court: first published court in the club's district area.
do $$
declare
  ha_court uuid := (select id from public.courts where status = 'published' and province_code = '01' order by name limit 1);
  hcm_court uuid := (select id from public.courts where status = 'published' and province_code = '79' order by name limit 1);
  admin_seed uuid := (select user_id from public.club_members where club_id = 'c1ab0000-0000-4000-8000-000000000001' and role = 'admin' limit 1);
  s1 uuid := 'a5e55100-0000-4000-8000-000000000001';
  s2 uuid := 'a5e55100-0000-4000-8000-000000000002';
  s3 uuid := 'a5e55100-0000-4000-8000-000000000003';
  s4 uuid := 'a5e55100-0000-4000-8000-000000000004';
begin
  if ha_court is null or hcm_court is null then return; end if;
  insert into public.play_sessions (id, club_id, host_id, court_id, title, starts_at, ends_at, max_slots, min_level, max_level,
                                    total_cost_vnd, visibility) values
    (s1, 'c1ab0000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', ha_court,
     'Đánh đôi tối thứ 5', (date_trunc('day', now() at time zone 'Asia/Ho_Chi_Minh') at time zone 'Asia/Ho_Chi_Minh') + interval '2 days 18 hours', (date_trunc('day', now() at time zone 'Asia/Ho_Chi_Minh') at time zone 'Asia/Ho_Chi_Minh') + interval '2 days 20 hours', 4, 3, 5, 280000, 'club'),
    (s2, null, '11111111-1111-4111-8111-111111111111', ha_court,
     'Open doubles - all welcome', (date_trunc('day', now() at time zone 'Asia/Ho_Chi_Minh') at time zone 'Asia/Ho_Chi_Minh') + interval '3 days 7 hours', (date_trunc('day', now() at time zone 'Asia/Ho_Chi_Minh') at time zone 'Asia/Ho_Chi_Minh') + interval '3 days 9 hours', 8, null, null, 400000, 'public'),
    (s3, 'c1ab0000-0000-4000-8000-000000000002', '22222222-2222-4222-8222-222222222222', hcm_court,
     'Weekend morning games', (date_trunc('day', now() at time zone 'Asia/Ho_Chi_Minh') at time zone 'Asia/Ho_Chi_Minh') + interval '4 days 6 hours', (date_trunc('day', now() at time zone 'Asia/Ho_Chi_Minh') at time zone 'Asia/Ho_Chi_Minh') + interval '4 days 8 hours', 6, null, null, 500000, 'public'),
    (s4, 'c1ab0000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', ha_court,
     'Doubles night (played)', now() - interval '2 days', now() - interval '2 days' + interval '2 hours', 4, null, null, 240000, 'club')
  on conflict do nothing;

  -- s1 is full with a waitlist; s2 has a few players; s4 is a finished session with results.
  insert into public.session_participants (session_id, user_id, status, created_at)
  select s1, user_id, case when n <= 4 then 'joined' else 'waitlist' end, now() - make_interval(mins => (60 - n)::int)
  from (select user_id, row_number() over (order by (user_id = '11111111-1111-4111-8111-111111111111') desc, user_id) as n
        from public.club_members where club_id = 'c1ab0000-0000-4000-8000-000000000001' and status = 'active') m
  where n <= 6
  on conflict do nothing;
  insert into public.session_participants (session_id, user_id, status)
  select s2, id, 'joined' from public.profiles
  where id in ('11111111-1111-4111-8111-111111111111') or (id::text like '5eed0000-%' and province_code = '01' and right(id::text, 2)::int in (1, 3, 5))
  on conflict do nothing;
  insert into public.session_participants (session_id, user_id, status)
  select s3, '22222222-2222-4222-8222-222222222222', 'joined'
  on conflict do nothing;
  insert into public.session_participants (session_id, user_id, status)
  select s4, user_id, 'joined' from (select user_id from public.club_members
    where club_id = 'c1ab0000-0000-4000-8000-000000000001' and status = 'active'
    order by (user_id = '11111111-1111-4111-8111-111111111111') desc, user_id limit 4) m
  on conflict do nothing;

  -- Two results for s4: one confirmed, one waiting for an opponent. Players 1+2 vs 3+4 by roster order.
  with p as (select array_agg(user_id order by (user_id = '11111111-1111-4111-8111-111111111111') desc, user_id) as u
             from public.session_participants where session_id = s4 and status = 'joined'),
       m1 as (insert into public.session_matches (id, session_id, recorded_by, status, confirmed_by, resolved_at)
              select 'ae7c4000-0000-4000-8000-000000000001', s4, u[1], 'confirmed', u[3], now() from p
              on conflict do nothing returning id),
       m2 as (insert into public.session_matches (id, session_id, recorded_by, status)
              select 'ae7c4000-0000-4000-8000-000000000002', s4, u[1], 'pending' from p
              on conflict do nothing returning id)
  insert into public.match_players (match_id, user_id, side)
  select m.mid, p.u[i], case when i in (1, 2) then 'a' else 'b' end
  from p, (values ('ae7c4000-0000-4000-8000-000000000001'::uuid), ('ae7c4000-0000-4000-8000-000000000002'::uuid)) m (mid),
       generate_series(1, 4) i
  where cardinality(p.u) = 4
  on conflict do nothing;
  insert into public.match_games (match_id, game_no, score_a, score_b) values
    ('ae7c4000-0000-4000-8000-000000000001', 1, 21, 17), ('ae7c4000-0000-4000-8000-000000000001', 2, 18, 21), ('ae7c4000-0000-4000-8000-000000000001', 3, 21, 19),
    ('ae7c4000-0000-4000-8000-000000000002', 1, 21, 12), ('ae7c4000-0000-4000-8000-000000000002', 2, 21, 16)
  on conflict do nothing;
end $$;
