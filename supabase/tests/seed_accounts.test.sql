begin;
select plan(9);

select is((select count(*)::int from auth.users where email in ('player1@test.local', 'player2@test.local', 'admin@test.local') and email_confirmed_at is not null), 3, 'three pre-confirmed test accounts are seeded');
select is((select count(*)::int from public.profiles p join auth.users u on u.id = p.id where u.email like '%@test.local' and u.email in ('player1@test.local', 'player2@test.local', 'admin@test.local')), 3, 'each test account has a profile');
select is((select p.role from public.profiles p join auth.users u on u.id = p.id where u.email = 'admin@test.local'), 'admin', 'admin@test.local has the admin role');
select is((select p.role from public.profiles p join auth.users u on u.id = p.id where u.email = 'player1@test.local'), 'user', 'player1 is a plain user');

select is((select count(*)::int from auth.users where email in ('player1@test.local','player2@test.local','player3@test.local','player4@test.local','player5@test.local','admin@test.local','owner@test.local') and email_confirmed_at is not null), 7, 'all seven documented test accounts are seeded and confirmed');
select cmp_ok((select count(*)::int from public.courts where province_code = '01'), '>=', 30, 'at least 30 courts in Hà Nội');
select cmp_ok((select count(*)::int from public.courts where province_code = '79'), '>=', 30, 'at least 30 courts in TP.HCM');
select cmp_ok((select count(*)::int from public.reports where status = 'open'), '>=', 3, 'moderation queue is not empty');

-- A signed-in user cannot promote themselves (role is not in the UPDATE column grant).
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
select throws_ok($$update public.profiles set role = 'admin' where id = '11111111-1111-4111-8111-111111111111'$$, '42501', null, 'user cannot set own role');

select * from finish();
rollback;
