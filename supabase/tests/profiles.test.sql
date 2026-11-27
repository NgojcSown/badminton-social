begin;
select plan(13);

insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'a@test.local', '{"locale":"en","display_name":"Alice"}'),
  ('00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'b@test.local', '{}'),
  ('00000000-0000-0000-0000-0000000000c3', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'c@test.local', '{"locale":"fr"}');

-- trigger
select is((select count(*)::int from public.profiles where id in ('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000b2','00000000-0000-0000-0000-0000000000c3')), 3, 'trigger creates exactly one profile per user');
select is((select locale from public.profiles where id = '00000000-0000-0000-0000-0000000000a1'), 'en', 'locale taken from metadata');
select is((select display_name from public.profiles where id = '00000000-0000-0000-0000-0000000000a1'), 'Alice', 'display_name taken from metadata');
select is((select locale from public.profiles where id = '00000000-0000-0000-0000-0000000000b2'), 'vi', 'locale defaults to vi');
select is((select locale from public.profiles where id = '00000000-0000-0000-0000-0000000000c3'), 'vi', 'unsupported locale falls back to vi');

-- anon: denied
set local role anon;
select throws_ok($$select * from public.profiles$$, '42501', null, 'anon cannot read profiles');

-- authenticated as Alice
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);

select cmp_ok((select count(*)::int from public.profiles), '>=', 3, 'authenticated can read all profiles');

update public.profiles set display_name = 'Alice 2', province_code = '01', district_code = '005' where id = '00000000-0000-0000-0000-0000000000a1';
select is((select display_name from public.profiles where id = '00000000-0000-0000-0000-0000000000a1'), 'Alice 2', 'owner can update own profile');

with u as (update public.profiles set display_name = 'hacked' where id = '00000000-0000-0000-0000-0000000000b2' returning 1)
select is((select count(*)::int from u), 0, 'owner cannot update another user''s profile (0 rows)');

select throws_ok($$update public.profiles set id = gen_random_uuid() where id = '00000000-0000-0000-0000-0000000000a1'$$, '42501', null, 'owner cannot change id');
select throws_ok($$update public.profiles set locale = 'fr' where id = '00000000-0000-0000-0000-0000000000a1'$$, '23514', null, 'invalid locale rejected');
select throws_ok($$insert into public.profiles (id) values (gen_random_uuid())$$, '42501', null, 'authenticated cannot insert profiles');
select throws_ok($$delete from public.profiles where id = '00000000-0000-0000-0000-0000000000a1'$$, '42501', null, 'authenticated cannot delete profiles');

select * from finish();
rollback;
