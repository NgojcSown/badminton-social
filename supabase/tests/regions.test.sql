begin;
select plan(8);

select is((select count(*)::int from public.regions where province_code = '01'), 30, 'Hà Nội has 30 districts');
select is((select count(*)::int from public.regions where province_code = '79'), 22, 'TP.HCM has 22 districts');
select is((select count(*)::int from public.regions where district_name_vi is null or district_name_en is null), 0, 'all districts have vi and en names');

-- allowed: public read for anon and authenticated
set local role anon;
select is((select count(*)::int from public.regions), 52, 'anon can read regions');
select throws_ok($$insert into public.regions values ('999','01','a','a','a','a')$$, '42501', null, 'anon cannot insert regions');

set local role authenticated;
select is((select count(*)::int from public.regions), 52, 'authenticated can read regions');
select throws_ok($$update public.regions set district_name_en = 'x'$$, '42501', null, 'authenticated cannot update regions');
select throws_ok($$delete from public.regions$$, '42501', null, 'authenticated cannot delete regions');

select * from finish();
rollback;
