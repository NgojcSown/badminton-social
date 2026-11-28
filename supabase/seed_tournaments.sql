-- Tournaments seed (ITA-33). Runs after seed_r1.sql so profile levels are final.
--   T1 "Hà Nội Open 2026"          finished   HN  groups + knockout, 8 singles, all results confirmed, champion set
--   T2 "Sài Gòn Mùa Mưa Cup"       in_progress HCM groups + knockout, 8 singles: 8 group matches confirmed, 1 waiting
--                                   for confirmation, 1 disputed, 2 scheduled (organiser player2 resolves the dispute)
--   T3 "Cầu Giấy Doubles Open"     registration_open HN doubles, 4 approved pairs, 1 pending pair, player1 has a
--                                   partner invite to accept (organiser player3)
-- Results go through finalize_tournament_match, so match_results rows and advancement match real play.

create or replace function pg_temp.seed_games(p_a_wins boolean, p_three boolean) returns jsonb language sql as $$
  select case
    when p_a_wins and not p_three then '[{"a":21,"b":14},{"a":21,"b":17}]'::jsonb
    when p_a_wins and p_three then '[{"a":15,"b":21},{"a":21,"b":18},{"a":21,"b":19}]'::jsonb
    when not p_a_wins and not p_three then '[{"a":12,"b":21},{"a":17,"b":21}]'::jsonb
    else '[{"a":21,"b":16},{"a":19,"b":21},{"a":18,"b":21}]'::jsonb end;
$$;

-- Enters a score as entry A's first player; state: 'confirmed' | 'awaiting' | 'disputed'.
create or replace function pg_temp.seed_play(p_match uuid, p_a_wins boolean, p_three boolean, p_state text) returns void language plpgsql as $$
declare m public.tournament_matches; g jsonb; n int := 0; p1a uuid; p1b uuid;
begin
  select * into m from public.tournament_matches where id = p_match;
  select player1_id into p1a from public.tournament_entries where id = m.entry_a;
  select player1_id into p1b from public.tournament_entries where id = m.entry_b;
  delete from public.tournament_match_games where match_id = p_match;
  for g in select * from jsonb_array_elements(pg_temp.seed_games(p_a_wins, p_three)) loop
    n := n + 1;
    insert into public.tournament_match_games values (p_match, n, (g ->> 'a')::int, (g ->> 'b')::int);
  end loop;
  update public.tournament_matches
  set entered_by = p1a, status = case p_state when 'disputed' then 'disputed' else 'awaiting_confirmation' end
  where id = p_match;
  if p_state = 'confirmed' then perform public.finalize_tournament_match(p_match, p1b); end if;
end $$;

-- 8 entries ordered by seed -> two snake groups of 4 (round robin) + semi-finals A1-B2, B1-A2 and a final.
create or replace function pg_temp.seed_bracket8(p_t uuid, p_entries uuid[], p_start timestamptz, p_court text) returns void language plpgsql as $$
declare
  grp uuid[][] := array[array[p_entries[1], p_entries[4], p_entries[5], p_entries[8]], array[p_entries[2], p_entries[3], p_entries[6], p_entries[7]]];
  pairs int[][] := array[[1,4],[2,3],[1,3],[4,2],[1,2],[3,4]];
  g int; i int; s1 uuid; s2 uuid; fin uuid;
begin
  for i in 1..8 loop
    update public.tournament_entries set seed = i, group_no = case when i in (1, 4, 5, 8) then 1 else 2 end
    where id = p_entries[i];
  end loop;
  for g in 1..2 loop
    for i in 1..6 loop
      insert into public.tournament_matches (tournament_id, stage, group_no, round, match_no, entry_a, entry_b, status, court_label, scheduled_at)
      values (p_t, 'group', g, (i + 1) / 2, i, grp[g][pairs[i][1]], grp[g][pairs[i][2]], 'scheduled',
              p_court || ' ' || (1 + (i % 4)), p_start + ((g - 1) * 6 + i) * interval '40 minutes');
    end loop;
  end loop;
  insert into public.tournament_matches (tournament_id, stage, round, match_no, src_a, src_b, status, court_label, scheduled_at)
  values (p_t, 'knockout', 1, 1, '{"group":1,"rank":1}', '{"group":2,"rank":2}', 'waiting', p_court || ' 1', p_start + interval '1 day')
  returning id into s1;
  insert into public.tournament_matches (tournament_id, stage, round, match_no, src_a, src_b, status, court_label, scheduled_at)
  values (p_t, 'knockout', 1, 2, '{"group":2,"rank":1}', '{"group":1,"rank":2}', 'waiting', p_court || ' 2', p_start + interval '1 day')
  returning id into s2;
  insert into public.tournament_matches (tournament_id, stage, round, match_no, status, court_label, scheduled_at)
  values (p_t, 'knockout', 2, 1, 'waiting', p_court || ' 1', p_start + interval '1 day 2 hours') returning id into fin;
  update public.tournament_matches set next_match_id = fin, next_slot = 'a' where id = s1;
  update public.tournament_matches set next_match_id = fin, next_slot = 'b' where id = s2;
end $$;

do $$
declare
  hn_court uuid := (select id from public.courts where status = 'published' and province_code = '01' order by name limit 1);
  hcm_court uuid := (select id from public.courts where status = 'published' and province_code = '79' order by name limit 1);
  hn_court_district text := (select district_code from public.courts where id = (select id from public.courts where status = 'published' and province_code = '01' order by name limit 1));
  hcm_court_district text := (select district_code from public.courts where id = (select id from public.courts where status = 'published' and province_code = '79' order by name limit 1));
  t1 uuid := 'f0a70000-0000-4000-8000-000000000001';
  t2 uuid := 'f0a70000-0000-4000-8000-000000000002';
  t3 uuid := 'f0a70000-0000-4000-8000-000000000003';
  players uuid[];
  ents uuid[];
  pid uuid;
  eid uuid;
  mid record;
  k int;
begin
  if hn_court is null or hcm_court is null then return; end if;

  -- ===== T1: finished, Hà Nội =====
  insert into public.tournaments (id, name, description, organiser_id, organiser_club_id, province_code, district_code, court_id,
    starts_on, ends_on, format, bracket_type, level_min, level_max, max_entries, status, created_at)
  values (t1, 'Hà Nội Open 2026', 'Giải đơn mở rộng cho mọi trình độ. Vòng bảng rồi knock-out.', '11111111-1111-4111-8111-111111111111',
    'c1ab0000-0000-4000-8000-000000000001', '01', hn_court_district, hn_court,
    current_date - 14, current_date - 13, 'singles', 'groups_knockout', 1, 7, 8, 'in_progress', now() - interval '30 days');
  select array_agg(id order by skill_level desc nulls last, id) into players from (
    select id, skill_level from public.profiles where id::text like '5eed0000-%' and province_code = '01' order by id limit 8) s;
  ents := '{}';
  foreach pid in array players loop
    insert into public.tournament_entries (tournament_id, player1_id, status, decided_at, created_at)
    values (t1, pid, 'approved', now() - interval '20 days', now() - interval '25 days') returning id into eid;
    ents := ents || eid;
  end loop;
  perform pg_temp.seed_bracket8(t1, ents, now() - interval '14 days', 'Sân');
  k := 0;
  for mid in select id from public.tournament_matches where tournament_id = t1 and stage = 'group' order by group_no, match_no loop
    k := k + 1;
    perform pg_temp.seed_play(mid.id, k % 4 <> 0, k % 3 = 0, 'confirmed');
  end loop;
  k := 0;
  for mid in select id from public.tournament_matches where tournament_id = t1 and stage = 'knockout' order by round, match_no loop
    k := k + 1;
    perform pg_temp.seed_play(mid.id, k <> 2, k = 3, 'confirmed');
  end loop;

  -- ===== T2: in progress, TP.HCM =====
  insert into public.tournaments (id, name, description, organiser_id, organiser_club_id, province_code, district_code, court_id,
    starts_on, ends_on, format, bracket_type, level_min, level_max, max_entries, status, created_at)
  values (t2, 'Sài Gòn Mùa Mưa Cup', 'Giải đơn nam nữ, vòng bảng đang diễn ra.', '22222222-2222-4222-8222-222222222222',
    'c1ab0000-0000-4000-8000-000000000002', '79', hcm_court_district, hcm_court,
    current_date, current_date + 2, 'singles', 'groups_knockout', 1, 7, 8, 'in_progress', now() - interval '12 days');
  select array_agg(id order by skill_level desc nulls last, id) into players from (
    select id, skill_level from public.profiles where id::text like '5eed0000-%' and province_code = '79' order by id limit 8) s;
  ents := '{}';
  foreach pid in array players loop
    insert into public.tournament_entries (tournament_id, player1_id, status, decided_at, created_at)
    values (t2, pid, 'approved', now() - interval '6 days', now() - interval '10 days') returning id into eid;
    ents := ents || eid;
  end loop;
  perform pg_temp.seed_bracket8(t2, ents, date_trunc('hour', now()) + interval '2 hours', 'Sân');
  k := 0;
  for mid in select id from public.tournament_matches where tournament_id = t2 and stage = 'group' order by group_no, match_no loop
    k := k + 1;
    if k <= 8 then perform pg_temp.seed_play(mid.id, k % 3 <> 0, k % 2 = 0, 'confirmed');
    elsif k = 9 then perform pg_temp.seed_play(mid.id, true, false, 'awaiting');
    elsif k = 10 then perform pg_temp.seed_play(mid.id, false, true, 'disputed');
    end if;
  end loop;

  -- ===== T3: open for registration, doubles, Hà Nội =====
  insert into public.tournaments (id, name, description, organiser_id, province_code, district_code, court_id,
    starts_on, ends_on, format, bracket_type, level_min, level_max, max_entries, status, created_at)
  values (t3, 'Cầu Giấy Doubles Open', 'Giải đôi trình 2-6. Đăng ký theo cặp, BTC duyệt.', '44444444-4444-4444-8444-444444444444',
    '01', hn_court_district, hn_court, current_date + 14, current_date + 15, 'doubles', 'groups_knockout', 2, 6, 16,
    'registration_open', now() - interval '3 days');
  select array_agg(id order by id) into players from (
    select id from public.profiles where id::text like '5eed0000-%' and province_code = '01' and skill_level between 2 and 6
    order by id limit 11) s;
  for k in 0..3 loop
    insert into public.tournament_entries (tournament_id, player1_id, player2_id, status, decided_at, created_at)
    values (t3, players[1 + k * 2], players[2 + k * 2], 'approved', now() - interval '1 day', now() - interval '2 days');
  end loop;
  insert into public.tournament_entries (tournament_id, player1_id, player2_id, status, created_at)
  values (t3, players[9], players[10], 'pending', now() - interval '1 hour');
  -- player1 was invited as a partner by another seed player (accept it in the app).
  if players[11] is not null then
    insert into public.tournament_entries (tournament_id, player1_id, player2_id, status, created_at)
    values (t3, players[11], '11111111-1111-4111-8111-111111111111', 'invited', now() - interval '30 minutes') returning id into eid;
    insert into public.notifications (user_id, actor_id, type, data)
    values ('11111111-1111-4111-8111-111111111111', players[11], 'session_reminder',
      jsonb_build_object('event', 'tournament_partner_invite', 'tournament_id', t3, 'entry_id', eid, 'title', 'Cầu Giấy Doubles Open'));
  end if;
end $$;
