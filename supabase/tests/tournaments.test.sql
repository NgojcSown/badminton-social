begin;
select plan(69);

-- player1 = 1111 (organiser), player2 = 2222, admin = 3333, seed players 5eed...01-30.
create temp table _ids (k text primary key, v uuid);
grant select, insert, update on _ids to authenticated;

create function pg_temp.affected(q text) returns int language plpgsql as $$
declare n int; begin execute q; get diagnostics n = row_count; return n; end $$;
grant execute on function pg_temp.affected(text) to authenticated;

update public.profiles set skill_level = 4 where id in
  ('11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222', '33333333-3333-4333-8333-333333333333',
   '5eed0000-0000-4000-8000-000000000001', '5eed0000-0000-4000-8000-000000000003', '5eed0000-0000-4000-8000-000000000005',
   '5eed0000-0000-4000-8000-000000000007', '5eed0000-0000-4000-8000-000000000009');
update public.profiles set skill_level = 7 where id = '5eed0000-0000-4000-8000-000000000011';

-- ===== validation of games (pure) =====
select lives_ok($$select public.validate_tournament_games('[{"a":21,"b":15},{"a":21,"b":19}]')$$, '2-0 accepted');
select lives_ok($$select public.validate_tournament_games('[{"a":21,"b":15},{"a":19,"b":21},{"a":30,"b":29}]')$$, '2-1 with 30-29 accepted');
select throws_ok($$select public.validate_tournament_games('[{"a":21,"b":20},{"a":21,"b":10}]')$$, '22023', null, '21-20 rejected');
select throws_ok($$select public.validate_tournament_games('[{"a":31,"b":29},{"a":21,"b":10}]')$$, '22023', null, '31-29 rejected');
select throws_ok($$select public.validate_tournament_games('[{"a":21,"b":10}]')$$, '22023', null, 'one game is not a match');
select throws_ok($$select public.validate_tournament_games('[{"a":21,"b":10},{"a":21,"b":12},{"a":21,"b":9}]')$$, '22023', null, 'no third game after 2-0');
select throws_ok($$select public.validate_tournament_games('[{"a":21,"b":10},{"a":15,"b":21}]')$$, '22023', null, '1-1 is not decided');

-- ===== create / open =====
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
insert into _ids select 'court', id from public.courts where status = 'published' and province_code = '01' limit 1;
insert into _ids select 't', public.create_tournament('Test Cup', null, null, '01', '005', (select v from _ids where k = 'court'),
  current_date + 7, current_date + 8, 'singles', 'single_elimination', 2::smallint, 6::smallint, 8, 2::smallint);
select is((select status from public.tournaments where id = (select v from _ids where k = 't')), 'draft', 'new tournament is a draft');
select throws_ok($$select public.create_tournament('x', null, null, '01', '005', null, current_date + 1, current_date + 2, 'singles', 'single_elimination', 1::smallint, 7::smallint, 8)$$,
  '22023', null, 'name too short');
select throws_ok($$select public.create_tournament('Club cup', null, 'c1ab0000-0000-4000-8000-000000000002', '01', '005', null, current_date + 1, current_date + 2, 'singles', 'single_elimination', 1::smallint, 7::smallint, 8)$$,
  '42501', null, 'cannot organise for a club you do not administer');

-- drafts are hidden from other players
select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}', true);
select is((select count(*)::int from public.tournaments where id = (select v from _ids where k = 't')), 0, 'draft is invisible to others');
select throws_ok($$select public.register_tournament((select v from _ids where k = 't'))$$, '23514', null, 'cannot register while a draft');
select throws_ok($$select public.open_tournament_registration((select v from _ids where k = 't'))$$, 'P0002', null, 'only the organiser opens registration');

select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
select lives_ok($$select public.open_tournament_registration((select v from _ids where k = 't'))$$, 'organiser opens registration');
select is((select count(*)::int from public.list_tournaments(null, null, null, 'registration_open') where name = 'Test Cup'), 1, 'directory lists it');

-- ===== registration =====
select set_config('request.jwt.claims', '{"sub":"5eed0000-0000-4000-8000-000000000011","role":"authenticated"}', true);
select throws_ok($$select public.register_tournament((select v from _ids where k = 't'))$$, '22023', null, 'level 7 is outside 2-6');
select throws_ok($$select public.register_tournament((select v from _ids where k = 't'), '5eed0000-0000-4000-8000-000000000001')$$, '22023', null, 'singles take no partner');

do $$
declare n int; begin
  for n in select unnest(array[1, 3, 5, 7]) loop
    perform set_config('request.jwt.claims', format('{"sub":"5eed0000-0000-4000-8000-%s","role":"authenticated"}', lpad(n::text, 12, '0')), true);
    insert into _ids select 'e' || n, public.register_tournament((select v from _ids where k = 't'));
  end loop;
end $$;
select set_config('request.jwt.claims', '{"sub":"5eed0000-0000-4000-8000-000000000001","role":"authenticated"}', true);
select throws_ok($$select public.register_tournament((select v from _ids where k = 't'))$$, '23505', null, 'cannot register twice');
select is((select count(*)::int from public.tournament_entries where tournament_id = (select v from _ids where k = 't')), 1,
  'a player sees only their own pending entry');

-- ===== review =====
select set_config('request.jwt.claims', '{"sub":"5eed0000-0000-4000-8000-000000000003","role":"authenticated"}', true);
select throws_ok($$select public.review_tournament_entry((select v from _ids where k = 'e3'), true)$$, 'P0002', null, 'players cannot approve entries');
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
select lives_ok($$select public.review_tournament_entry((select v from _ids where k = 'e' || n::text), true) from generate_series(1, 7, 2) n$$, 'organiser approves 4 entries');
select is((select count(*)::int from public.tournament_entries where tournament_id = (select v from _ids where k = 't') and status = 'approved'), 4, 'four approved');
select throws_ok($$select public.generate_tournament_bracket((select v from _ids where k = 't'), '{"seeds":[],"matches":[]}')$$, '22023', null, 'plan must match approved entries');

-- ===== bracket (4 entries single elimination: seeds e1 v e7, e3 v e5, final) =====
select set_config('request.jwt.claims', '{"sub":"5eed0000-0000-4000-8000-000000000001","role":"authenticated"}', true);
select throws_ok($$select public.generate_tournament_bracket((select v from _ids where k = 't'), '{}')$$, 'P0002', null, 'players cannot generate a bracket');
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
select lives_ok($$select public.generate_tournament_bracket((select v from _ids where k = 't'), jsonb_build_object(
  'seeds', jsonb_build_array((select v from _ids where k = 'e1'), (select v from _ids where k = 'e3'), (select v from _ids where k = 'e5'), (select v from _ids where k = 'e7')),
  'groups', null,
  'matches', jsonb_build_array(
    jsonb_build_object('key', 'K1-1', 'stage', 'knockout', 'round', 1, 'match_no', 1, 'a', jsonb_build_object('entry', (select v from _ids where k = 'e1')), 'b', jsonb_build_object('entry', (select v from _ids where k = 'e7')), 'next', 'K2-1', 'next_slot', 'a'),
    jsonb_build_object('key', 'K1-2', 'stage', 'knockout', 'round', 1, 'match_no', 2, 'a', jsonb_build_object('entry', (select v from _ids where k = 'e3')), 'b', jsonb_build_object('entry', (select v from _ids where k = 'e5')), 'next', 'K2-1', 'next_slot', 'b'),
    jsonb_build_object('key', 'K2-1', 'stage', 'knockout', 'round', 2, 'match_no', 1, 'a', null, 'b', null, 'next', null, 'next_slot', null))))$$,
  'organiser generates the bracket');
select is((select status from public.tournaments where id = (select v from _ids where k = 't')), 'in_progress', 'tournament starts');
insert into _ids select 'm1', id from public.tournament_matches where tournament_id = (select v from _ids where k = 't') and round = 1 and match_no = 1;
insert into _ids select 'm2', id from public.tournament_matches where tournament_id = (select v from _ids where k = 't') and round = 1 and match_no = 2;
insert into _ids select 'mf', id from public.tournament_matches where tournament_id = (select v from _ids where k = 't') and round = 2;
select is((select status from public.tournament_matches where id = (select v from _ids where k = 'mf')), 'waiting', 'final waits for the semi-finals');
select lives_ok($$select public.schedule_tournament_match((select v from _ids where k = 'm1'), 'Court 2', now() + interval '1 day')$$, 'organiser schedules a match');

-- ===== score entry and confirmation =====
-- organiser (not a player) and outsiders cannot enter scores
select throws_ok($$select public.enter_tournament_score((select v from _ids where k = 'm1'), '[{"a":21,"b":10},{"a":21,"b":12}]')$$, '42501', null, 'organiser is not a player');
select set_config('request.jwt.claims', '{"sub":"5eed0000-0000-4000-8000-000000000003","role":"authenticated"}', true);
select throws_ok($$select public.enter_tournament_score((select v from _ids where k = 'm1'), '[{"a":21,"b":10},{"a":21,"b":12}]')$$, '42501', null, 'player of another match cannot enter');
select set_config('request.jwt.claims', '{"sub":"5eed0000-0000-4000-8000-000000000001","role":"authenticated"}', true);
select is((select count(*)::int from public.notifications where user_id = '5eed0000-0000-4000-8000-000000000001' and data ->> 'event' = 'tournament_scheduled'), 1, 'schedule notifies players');
select throws_ok($$select public.withdraw_tournament_entry((select v from _ids where k = 'e1'))$$, '23514', null, 'cannot withdraw after the start');
select throws_ok($$select public.enter_tournament_score((select v from _ids where k = 'm1'), '[{"a":21,"b":20},{"a":21,"b":12}]')$$, '22023', null, 'invalid score rejected on entry');
select lives_ok($$select public.enter_tournament_score((select v from _ids where k = 'm1'), '[{"a":21,"b":17},{"a":21,"b":12}]')$$, 'player enters a valid score');
select throws_ok($$select public.respond_tournament_score((select v from _ids where k = 'm1'), true)$$, '42501', null, 'entering player cannot confirm their own score');
select is((select status from public.tournament_matches where id = (select v from _ids where k = 'm1')), 'awaiting_confirmation', 'waits for the opponent');
select is((select count(*)::int from public.session_matches where tournament_match_id = (select v from _ids where k = 'm1')), 0, 'unconfirmed score is not in match results');
select set_config('request.jwt.claims', '{"sub":"5eed0000-0000-4000-8000-000000000007","role":"authenticated"}', true);
select lives_ok($$select public.respond_tournament_score((select v from _ids where k = 'm1'), true)$$, 'opponent confirms');
select is((select winner_entry_id from public.tournament_matches where id = (select v from _ids where k = 'm1')), (select v from _ids where k = 'e1'), 'winner recorded');
select is((select entry_a from public.tournament_matches where id = (select v from _ids where k = 'mf')), (select v from _ids where k = 'e1'), 'winner advances to the final');
select is((select count(*)::int from public.session_matches sm join public.match_players mp on mp.match_id = sm.id
           where sm.tournament_match_id = (select v from _ids where k = 'm1') and sm.status = 'confirmed'), 2, 'confirmed match is written to match results');
select is((select count(*)::int from public.rating_input_matches where tournament_match_id = (select v from _ids where k = 'm1')), 2, 'and feeds the rating view');

-- dispute -> organiser resolves
select set_config('request.jwt.claims', '{"sub":"5eed0000-0000-4000-8000-000000000003","role":"authenticated"}', true);
select lives_ok($$select public.enter_tournament_score((select v from _ids where k = 'm2'), '[{"a":21,"b":10},{"a":21,"b":12}]')$$, 'semi 2 score entered');
select set_config('request.jwt.claims', '{"sub":"5eed0000-0000-4000-8000-000000000005","role":"authenticated"}', true);
select lives_ok($$select public.respond_tournament_score((select v from _ids where k = 'm2'), false)$$, 'opponent disputes');
select throws_ok($$select public.resolve_tournament_dispute((select v from _ids where k = 'm2'), '[{"a":10,"b":21},{"a":12,"b":21}]')$$, 'P0002', null, 'a player cannot resolve the dispute');
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
select lives_ok($$select public.resolve_tournament_dispute((select v from _ids where k = 'm2'), '[{"a":19,"b":21},{"a":18,"b":21}]')$$, 'organiser resolves');
select is((select winner_entry_id from public.tournament_matches where id = (select v from _ids where k = 'm2')), (select v from _ids where k = 'e5'), 'organiser score decides the winner');

-- final -> champion
select is((select status from public.tournament_matches where id = (select v from _ids where k = 'mf')), 'scheduled', 'final opens when both semis are done');
select set_config('request.jwt.claims', '{"sub":"5eed0000-0000-4000-8000-000000000005","role":"authenticated"}', true);
select public.enter_tournament_score((select v from _ids where k = 'mf'), '[{"a":15,"b":21},{"a":21,"b":18},{"a":19,"b":21}]');
select set_config('request.jwt.claims', '{"sub":"5eed0000-0000-4000-8000-000000000001","role":"authenticated"}', true);
select public.respond_tournament_score((select v from _ids where k = 'mf'), true);
select is((select champion_entry_id from public.tournaments where id = (select v from _ids where k = 't')), (select v from _ids where k = 'e5'), 'champion is set');
select is((select status from public.tournaments where id = (select v from _ids where k = 't')), 'finished', 'tournament is finished');

-- no direct writes
select throws_ok($$update public.tournament_matches set status = 'confirmed'$$, '42501', null, 'clients cannot update matches directly');
select throws_ok($$insert into public.tournament_match_games values ((select v from _ids where k = 'm1'), 3, 21, 1)$$, '42501', null, 'clients cannot insert games');

-- ===== seeded tournaments (seed_tournaments.sql) =====
select is((select status || ':' || (champion_entry_id is not null)::text from public.tournaments where id = 'f0a70000-0000-4000-8000-000000000001'), 'finished:true',
  'seed: Hà Nội Open is finished with a champion');
select is((select count(*)::int from public.tournament_matches where tournament_id = 'f0a70000-0000-4000-8000-000000000001' and status = 'confirmed'), 15,
  'seed: 12 group + 3 knockout matches confirmed');
select is((select count(*)::int from public.session_matches sm join public.tournament_matches tm on tm.id = sm.tournament_match_id
           where tm.tournament_id = 'f0a70000-0000-4000-8000-000000000001' and sm.status = 'confirmed'), 15, 'seed: results are in match results');
select is((select count(distinct entry_id)::int from public.tournament_group_standings('f0a70000-0000-4000-8000-000000000001') where rank <= 2), 4, 'seed: standings give 4 qualifiers');
select is((select string_agg(status, ',' order by status) from (select distinct status from public.tournament_matches where tournament_id = 'f0a70000-0000-4000-8000-000000000002') x),
  'awaiting_confirmation,confirmed,disputed,scheduled,waiting', 'seed: HCM tournament is mid-way with every match state');
select is((select count(*)::int from public.tournament_entries where tournament_id = 'f0a70000-0000-4000-8000-000000000003' and status = 'approved'), 4, 'seed: open tournament has 4 approved pairs');

-- ===== doubles: partner invite =====
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
insert into _ids select 'd', public.create_tournament('Doubles Cup', null, null, '01', '005', null, current_date + 7, current_date + 8,
  'doubles', 'groups_knockout', 1::smallint, 7::smallint, 8, 2::smallint);
select public.open_tournament_registration((select v from _ids where k = 'd'));
select set_config('request.jwt.claims', '{"sub":"5eed0000-0000-4000-8000-000000000003","role":"authenticated"}', true);
select throws_ok($$select public.register_tournament((select v from _ids where k = 'd'))$$, '22023', null, 'pairs need a partner');
select throws_ok($$select public.register_tournament((select v from _ids where k = 'd'), '5eed0000-0000-4000-8000-000000000003')$$, '22023', null, 'cannot partner yourself');
insert into _ids select 'de', public.register_tournament((select v from _ids where k = 'd'), '5eed0000-0000-4000-8000-000000000009');
select is((select status from public.tournament_entries where id = (select v from _ids where k = 'de')), 'invited', 'pair waits for the partner');
select is((select count(*)::int from public.notifications where user_id = '5eed0000-0000-4000-8000-000000000009' and data ->> 'event' = 'tournament_partner_invite'), 0, 'partner notification is private to the partner');
select set_config('request.jwt.claims', '{"sub":"5eed0000-0000-4000-8000-000000000005","role":"authenticated"}', true);
select throws_ok($$select public.respond_tournament_partner((select v from _ids where k = 'de'), true)$$, 'P0002', null, 'only the invited partner can accept');
select set_config('request.jwt.claims', '{"sub":"5eed0000-0000-4000-8000-000000000009","role":"authenticated"}', true);
select is((select count(*)::int from public.notifications where user_id = '5eed0000-0000-4000-8000-000000000009' and data ->> 'event' = 'tournament_partner_invite'), 1, 'partner is notified');
select lives_ok($$select public.respond_tournament_partner((select v from _ids where k = 'de'), true)$$, 'partner accepts');
select is((select status from public.tournament_entries where id = (select v from _ids where k = 'de')), 'pending', 'pair now waits for the organiser');
select throws_ok($$select public.register_tournament((select v from _ids where k = 'd'), '5eed0000-0000-4000-8000-000000000001')$$, '23505', null, 'a registered player cannot register again');
select lives_ok($$select public.withdraw_tournament_entry((select v from _ids where k = 'de'))$$, 'either partner can withdraw before the start');
select is((select status from public.tournament_entries where id = (select v from _ids where k = 'de')), 'withdrawn', 'entry withdrawn');

select * from finish();
rollback;
