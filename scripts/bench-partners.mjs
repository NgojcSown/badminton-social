// ITA-26 AC4: search_partners() latency with 10k discoverable profiles (p95 target < 300 ms).
// Seeds N profiles (default 10000) with home points around Hanoi and 2 availability slots each inside ONE transaction,
// times ITER calls per scenario as the `authenticated` role (RLS + security definer path, like the app), prints
// p50/p95/max, then ROLLBACKs so the database is left untouched. Needs the local stack.
// Usage: node scripts/bench-partners.mjs   (env: PROFILES=10000 ITER=200 DB_CONTAINER=supabase_db_badminton-social)
import { spawn } from "node:child_process";

const container = process.env.DB_CONTAINER ?? "supabase_db_badminton-social";
const N = Number(process.env.PROFILES ?? 10000);
const ITER = Number(process.env.ITER ?? 200);
const ME = "b3bc0000-0000-4000-8000-000000000000";

const scenarios = {
  "default (10 km, nearest first)": "p_max_km => 10",
  "wide radius (50 km)": "p_max_km => 50",
  "level 3-5 + doubles":
    "p_max_km => 20, p_min_level => 3::smallint, p_max_level => 5::smallint, p_play_style => 'doubles'",
  "weekday 2 evening window":
    "p_max_km => 20, p_weekday => 2::smallint, p_from => time '18:00', p_to => time '21:00'",
  "match my slots": "p_max_km => 20, p_match_my_slots => true",
  "page 3 (offset 40)": "p_max_km => 20, p_offset => 40",
};

const sql = `
\\set ON_ERROR_STOP on
begin;
insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token,
  email_change_token_new, email_change, email_change_token_current, phone_change, phone_change_token, reauthentication_token)
select case when g = 0 then '${ME}'::uuid else gen_random_uuid() end, '00000000-0000-0000-0000-000000000000',
  'authenticated', 'authenticated', 'bench' || g || '@bench.invalid', '', now(), '{}', '{}', now(), now(),
  '', '', '', '', '', '', '', ''
from generate_series(0, ${N}) g;
update public.profiles set display_name = 'Bench ' || id,
  skill_level = (1 + (abs(hashtext(id::text)) % 7))::smallint,
  play_style = (array['singles','doubles','mixed'])[1 + (abs(hashtext(id::text || 'x')) % 3)]
where id in (select id from auth.users where email like 'bench%@bench.invalid');
-- ~0.5 deg spread around Hanoi so a 10 km radius matches a few hundred players and 50 km a few thousand
insert into public.partner_locations (user_id, home_point)
select u.id, extensions.st_point(105.85 + (random() - 0.5) * 0.8, 21.03 + (random() - 0.5) * 0.8)::extensions.geography
from auth.users u where u.email like 'bench%@bench.invalid';
update public.partner_locations set home_point = extensions.st_point(105.85, 21.03)::extensions.geography where user_id = '${ME}';
insert into public.availability_slots (user_id, weekday, start_time, end_time)
select u.id, d, time '17:00' + (h || ' hours')::interval, time '19:00' + (h || ' hours')::interval
from auth.users u, lateral (select 1 + (abs(hashtext(u.id::text)) % 7) as d, abs(hashtext(u.id::text || 'h')) % 3 as h
  union all select 1 + (abs(hashtext(u.id::text || 'b')) % 7), abs(hashtext(u.id::text || 'c')) % 3) s(d, h)
where u.email like 'bench%@bench.invalid' on conflict do nothing;
insert into public.availability_slots (user_id, weekday, start_time, end_time)
values ('${ME}', 2, '18:00', '20:00'), ('${ME}', 5, '17:00', '21:00');
analyze public.partner_locations; analyze public.profiles; analyze public.availability_slots;
select set_config('request.jwt.claim.sub', '${ME}', true), set_config('request.jwt.claims', '{"sub":"${ME}","role":"authenticated"}', true) \\gset
create temp table bench_result (scenario text, ms double precision, rows integer);
grant all on bench_result to authenticated;
set local role authenticated;
${Object.entries(scenarios)
  .map(
    ([name, args]) => `do $$ declare t timestamptz; n integer; begin
  perform * from public.search_partners(${args});
  for i in 1..${ITER} loop
    t := clock_timestamp();
    select count(*) into n from public.search_partners(${args});
    insert into bench_result values ('${name}', extract(epoch from clock_timestamp() - t) * 1000, n);
  end loop; end $$;`,
  )
  .join("\n")}
reset role;
select 'profiles seeded: ' || count(*) from public.partner_locations;
select rpad(scenario, 34) || ' rows=' || rpad(max(rows)::text, 4) || ' p50=' || lpad(round(percentile_cont(0.5) within group (order by ms)::numeric, 1)::text, 7)
  || ' ms  p95=' || lpad(round(percentile_cont(0.95) within group (order by ms)::numeric, 1)::text, 7)
  || ' ms  max=' || lpad(round(max(ms)::numeric, 1)::text, 7) || ' ms'
from bench_result group by scenario order by min(ms) desc;
select 'WORST p95: ' || round(max(p95)::numeric, 1) || ' ms (target < 300)' from
  (select percentile_cont(0.95) within group (order by ms) p95 from bench_result group by scenario) x;
rollback;
`;

const p = spawn("docker", ["exec", "-i", container, "psql", "-U", "postgres", "-At", "-q"]);
let out = "";
let err = "";
p.stdout.on("data", (d) => (out += d));
p.stderr.on("data", (d) => (err += d));
p.on("close", (code) => {
  process.stdout.write(out);
  if (code !== 0) {
    process.stderr.write(err);
    process.exit(code);
  }
  const worst = Number(/WORST p95: ([\d.]+)/.exec(out)?.[1]);
  if (!(worst < 300)) {
    console.error("FAIL: p95 not under 300 ms");
    process.exit(1);
  }
});
p.stdin.end(sql);
