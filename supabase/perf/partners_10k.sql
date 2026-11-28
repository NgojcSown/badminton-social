-- Perf check for ITA-26 (not part of the default seed). Adds 10,000 throwaway players around Hà Nội/TP.HCM,
-- then times search_partners as player1. Run:
--   docker exec -i supabase_db_badminton-social psql -U postgres < supabase/perf/partners_10k.sql
-- Cleanup: delete from auth.users where email like 'perf%@test.local';
begin;
insert into auth.users (id, instance_id, aud, role, email, created_at, updated_at, raw_user_meta_data)
select ('9e7f0000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid, '00000000-0000-0000-0000-000000000000',
       'authenticated', 'authenticated', 'perf' || n || '@test.local', now(), now(), '{}'
from generate_series(1, 10000) n on conflict do nothing;
-- on_auth_user_created already made the profile rows; fill them in.
update public.profiles p set province_code = case when n % 2 = 0 then '01' else '79' end,
  district_code = case when n % 2 = 0 then '005' else '760' end,
  skill_level = 1 + n % 7, play_style = (array['singles', 'doubles', 'mixed'])[1 + n % 3]
from (select id, row_number() over () n from public.profiles where id::text like '9e7f0000-%') x where p.id = x.id;
insert into public.partner_locations (user_id, home_point)
select id, extensions.st_point(round((case when n % 2 = 0 then 105.80 else 106.70 end + random() * 0.4 - 0.2)::numeric, 2)::float8,
                               round((case when n % 2 = 0 then 21.03 else 10.78 end + random() * 0.4 - 0.2)::numeric, 2)::float8)::extensions.geography
from (select id, row_number() over () n from public.profiles where id::text like '9e7f0000-%') x on conflict do nothing;
insert into public.availability_slots (user_id, weekday, start_time, end_time)
select id, 1 + n % 7, time '18:00', time '20:00' from (select id, row_number() over () n from public.profiles where id::text like '9e7f0000-%') x on conflict do nothing;
commit;
analyze public.partner_locations; analyze public.profiles; analyze public.availability_slots;

begin;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
select public.set_home_location(21.03, 105.80);
explain (analyze, costs off, timing off) select * from public.search_partners(10, 3::smallint, 6::smallint, 'doubles', 2::smallint, '18:00', '20:00');
do $$
declare t0 timestamptz; ms double precision[] := '{}'; i int;
begin
  for i in 1..100 loop
    t0 := clock_timestamp();
    perform * from public.search_partners(10, 3::smallint, 6::smallint, null, null, null, null, false, 20, 0);
    ms := ms || extract(epoch from clock_timestamp() - t0) * 1000;
  end loop;
  raise notice 'search_partners x100: p50 % ms, p95 % ms, max % ms',
    round((select percentile_cont(0.5) within group (order by m) from unnest(ms) m)::numeric, 1),
    round((select percentile_cont(0.95) within group (order by m) from unnest(ms) m)::numeric, 1),
    round((select max(m) from unnest(ms) m)::numeric, 1);
end $$;
rollback;
