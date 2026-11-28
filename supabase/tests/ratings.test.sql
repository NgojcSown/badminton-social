begin;
select plan(26);

-- ===== Glicko-2 reference example (Glickman 2013): 1464.06 / 151.52 / 0.05999 =====
select ok(abs((select new_rating from public.glicko2_update(1500, 200, 0.06, array[1400, 1550, 1700]::float8[], array[30, 100, 300]::float8[], array[1, 0, 0]::float8[])) - 1464.06) < 1, 'reference rating within 1 point');
select ok(abs((select new_rd from public.glicko2_update(1500, 200, 0.06, array[1400, 1550, 1700]::float8[], array[30, 100, 300]::float8[], array[1, 0, 0]::float8[])) - 151.52) < 1, 'reference RD within 1 point');

-- ===== seed: both city leaderboards have >= 15 ranked players, per discipline =====
select cmp_ok((select count(*)::int from public.player_ratings pr join public.profiles p on p.id = pr.user_id
  where p.province_code = '01' and pr.discipline = 'singles' and pr.matches_played >= 5), '>=', 15, 'HN singles >= 15 ranked');
select cmp_ok((select count(*)::int from public.player_ratings pr join public.profiles p on p.id = pr.user_id
  where p.province_code = '79' and pr.discipline = 'doubles' and pr.matches_played >= 5), '>=', 15, 'HCM doubles >= 15 ranked');

-- ===== a brand new player with 2 confirmed matches is provisional =====
insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change, email_change_token_current, phone_change, phone_change_token, reauthentication_token)
values ('77770000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'rate1@test.invalid', '', now(), '{}', '{}', now(), now(), '', '', '', '', '', '', '', '');
update public.profiles set display_name = 'Rookie', skill_level = 1, province_code = '01', district_code = '005' where id = '77770000-0000-4000-8000-000000000001';

create temp table _m (k text primary key, v uuid);
create function pg_temp.play(p_key text, p_status text, p_rookie_wins boolean) returns void language plpgsql as $$
declare mid uuid := gen_random_uuid();
begin
  insert into public.session_matches (id, session_id, recorded_by, status, confirmed_by, resolved_at)
  values (mid, 'a7a70000-0000-4000-8000-000000000001', '77770000-0000-4000-8000-000000000001', 'pending', null, null);
  insert into public.match_players (match_id, user_id, side) values
    (mid, '77770000-0000-4000-8000-000000000001', 'a'), (mid, '5eed0000-0000-4000-8000-000000000001', 'b');
  insert into public.match_games (match_id, game_no, score_a, score_b)
  values (mid, 1, case when p_rookie_wins then 21 else 10 end, case when p_rookie_wins then 10 else 21 end),
         (mid, 2, case when p_rookie_wins then 21 else 12 end, case when p_rookie_wins then 12 else 21 end);
  insert into _m values (p_key, mid);
  if p_status <> 'pending' then
    update public.session_matches set status = p_status, confirmed_by = '5eed0000-0000-4000-8000-000000000001', resolved_at = now() where id = mid;
  end if;
end $$;

select pg_temp.play('pending', 'pending', true);
select pg_temp.play('disputed', 'disputed', true);
select is((select count(*)::int from public.player_ratings where user_id = '77770000-0000-4000-8000-000000000001'), 0, 'pending and disputed results do not create ratings');
select is((select matches_played from public.player_ratings where user_id = '5eed0000-0000-4000-8000-000000000001' and discipline = 'singles') >= 5, true, 'opponent unaffected row exists');

create temp table _before as select rating from public.player_ratings where user_id = '5eed0000-0000-4000-8000-000000000001' and discipline = 'singles';
select pg_temp.play('ok1', 'confirmed', true);
select is((select matches_played from public.player_ratings where user_id = '77770000-0000-4000-8000-000000000001' and discipline = 'singles'), 1, 'confirming updates the new player');
select cmp_ok((select rating from public.player_ratings where user_id = '5eed0000-0000-4000-8000-000000000001' and discipline = 'singles'), '<>', (select rating from _before), 'confirming also updates the opponent');
select pg_temp.play('ok2', 'confirmed', false);

-- idempotent: a from-scratch replay gives identical numbers
create temp table _snap as select user_id, discipline, rating, rd, volatility, matches_played, wins from public.player_ratings;
select public.recompute_ratings();
select is((select count(*)::int from (select * from _snap except select user_id, discipline, rating, rd, volatility, matches_played, wins from public.player_ratings) x), 0, 'recompute is idempotent (rows identical)');
select is((select count(*)::int from public.player_ratings) , (select count(*)::int from _snap), 'recompute keeps the same row count');

-- un-confirming a result removes its effect
update public.session_matches set status = 'disputed' where id = (select v from _m where k = 'ok2');
select is((select matches_played from public.player_ratings where user_id = '77770000-0000-4000-8000-000000000001' and discipline = 'singles'), 1, 'a result that becomes disputed stops counting');

-- ===== read API as a signed-in user =====
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
select cmp_ok((select count(*)::int from public.rating_leaderboard('01', 'singles')), '>=', 15, 'HN singles leaderboard non-empty (>= 15)');
select cmp_ok((select count(*)::int from public.rating_leaderboard('79', 'doubles')), '>=', 15, 'HCM doubles leaderboard non-empty (>= 15)');
select is((select count(*)::int from public.rating_leaderboard('01', 'singles') where user_id = '77770000-0000-4000-8000-000000000001'), 0, 'provisional player (<5 matches) is hidden from the ranks');
select is((select is_provisional from public.player_rating_summary('77770000-0000-4000-8000-000000000001') where discipline = 'singles'), true, 'profile shows provisional');
select ok((select bool_and(skill_level between 1 and 2) from public.rating_leaderboard('01', 'singles', 1::smallint, 2::smallint)), 'level band filter only returns that band');
select is((select count(*)::int from public.rating_leaderboard('01', 'singles') where rank = 1), 1, 'exactly one rank-1 player in the unfiltered list (seed has no rating ties)');

-- ===== writes are job-only =====
select throws_ok($$insert into public.player_ratings (user_id, discipline, rating, rd, volatility) values ('11111111-1111-4111-8111-111111111111', 'singles', 3000, 1, 0.01)$$, '42501', null, 'clients cannot write ratings');
select throws_ok($$select public.recompute_ratings()$$, '42501', null, 'clients cannot run the recompute');

-- ===== privacy: no direct table reads; RPCs honour blocks =====
select throws_ok($$select count(*) from public.player_ratings$$, '42501', null, 'direct select on player_ratings is denied');
select throws_ok($$select count(*) from public.rating_history$$, '42501', null, 'direct select on rating_history is denied');
select cmp_ok((select count(*)::int from public.rating_leaderboard('01', 'singles')), '>=', 15, 'leaderboard still returns data after the revoke');
select cmp_ok((select count(*)::int from public.player_rating_summary('5eed0000-0000-4000-8000-000000000001')), '>', 0, 'summary returns data for a visible player');
select set_config('request.jwt.claims', '{"sub":"5eed0000-0000-4000-8000-000000000001","role":"authenticated"}', true);
insert into public.user_blocks (blocker_id, blocked_id) values ('5eed0000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111');
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
select is((select count(*)::int from public.player_rating_summary('5eed0000-0000-4000-8000-000000000001')), 0, 'summary returns nothing for a player who blocked the caller');
select is((select count(*)::int from public.rating_leaderboard('01', 'singles') where user_id = '5eed0000-0000-4000-8000-000000000001'), 0, 'leaderboard omits a player who blocked the caller');
select is((select count(*)::int from public.player_rating_history('5eed0000-0000-4000-8000-000000000001', 'singles')), 0, 'history returns nothing for a player who blocked the caller');

select * from finish();
rollback;
