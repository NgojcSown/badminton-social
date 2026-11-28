begin;
select plan(16);

-- seed accounts: player1 = 1111..., admin = 3333...
select cmp_ok((select count(*)::int from public.courts where is_sample and province_code = '01' and status = 'published'), '>=', 30, 'seed has >= 30 Hà Nội sample courts');
select cmp_ok((select count(*)::int from public.courts where is_sample and province_code = '79' and status = 'published'), '>=', 30, 'seed has >= 30 TP.HCM sample courts');
select is((select count(*)::int from public.courts where not is_sample), 0, 'every seeded court is flagged is_sample');
select cmp_ok((select count(distinct district_code)::int from public.courts where province_code = '01'), '>=', 10, 'Hà Nội courts spread across districts');
select cmp_ok((select count(distinct district_code)::int from public.courts where province_code = '79'), '>=', 10, 'TP.HCM courts spread across districts');
select is((select count(*)::int from public.courts where name is null or address is null or phone is null or price_min_vnd is null or price_max_vnd is null or opening_hours = '{}'::jsonb or location is null), 0, 'seed rows are complete');

insert into public.courts (id, name, address, province_code, district_code, lat, lng, status)
values ('c0000000-0000-4000-8000-000000000001', 'Draft Court', '1 Test St', '01', '005', 21.0360, 105.7900, 'draft');

-- ===== public (anon) =====
set local role anon;
select is((select count(*)::int from public.courts where status = 'draft'), 0, 'anon cannot read drafts');
select cmp_ok((select count(*)::int from public.courts), '>=', 60, 'anon reads published courts');
select throws_ok($$insert into public.courts (name, address, province_code, district_code, lat, lng) values ('x', 'y', '01', '005', 21, 105)$$, '42501', null, 'anon cannot insert');

-- ===== plain user =====
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
select is((select count(*)::int from public.courts where status = 'draft'), 0, 'user cannot read drafts');
select throws_ok($$insert into public.courts (name, address, province_code, district_code, lat, lng) values ('x', 'y', '01', '005', 21, 105)$$, '42501', null, 'user cannot insert');
update public.courts set name = 'hacked' where status = 'published';
select is((select count(*)::int from public.courts where name = 'hacked'), 0, 'user cannot update (publish/edit)');

-- ===== admin =====
select set_config('request.jwt.claims', '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}', true);
select is((select count(*)::int from public.courts where status = 'draft'), 1, 'admin reads drafts');
select lives_ok($$update public.courts set status = 'published' where id = 'c0000000-0000-4000-8000-000000000001'$$, 'admin publishes');
select is((select count(*)::int from public.find_duplicate_courts('  draft court ', 21.0361, 105.7901)), 1, 'duplicate within 200 m is flagged (case-insensitive)');
select is((select count(*)::int from public.find_duplicate_courts('Draft Court', 21.0460, 105.7900)), 0, 'same name > 200 m away is not flagged');

select * from finish();
rollback;
