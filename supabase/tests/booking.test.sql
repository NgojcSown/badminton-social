begin;
select plan(55);

-- Venue 1 = b00c...01 (units 11,12,13), owner = 7777. player1 = 1111, player2 = 2222. Prices: Mon-Fri 06-16 70k/h, 16-22 120k/h; Sat-Sun 100k/h.
create temp table _ids (k text primary key, v uuid);
grant select, insert, update on _ids to authenticated, anon;
create temp table _t (k text primary key, v timestamptz);
grant select, insert, update on _t to authenticated, anon;

-- Local midnight of the next Monday strictly after today + 7 days, and the Saturday after it (far from seeded bookings).
insert into _t select 'mon', ((((now() at time zone 'Asia/Ho_Chi_Minh')::date + 8) + ((8 - extract(isodow from (now() at time zone 'Asia/Ho_Chi_Minh')::date + 8)::int) % 7))::timestamp at time zone 'Asia/Ho_Chi_Minh');
insert into _t select 'sat', v + interval '5 days' from _t where k = 'mon';

select is((select count(*)::int from public.courts where owner_id = '77777777-7777-4777-8777-777777777777' and booking_enabled), 3, 'seed: three bookable venues owned by owner@test.local');
select cmp_ok((select count(*)::int from public.court_bookings where status = 'confirmed'), '>=', 5, 'seed: existing bookings');
select is(public.local_isodow((select v from _t where k = 'mon')), 1::smallint, 'test fixture: mon is a Monday');

-- ===== price across time bands =====
select is(public.slot_price('b00c0000-0000-4000-8000-000000000001', (select v from _t where k = 'mon') + interval '6 hours'), 70000, 'weekday morning band');
select is(public.slot_price('b00c0000-0000-4000-8000-000000000001', (select v from _t where k = 'mon') + interval '15 hours'), 70000, 'last slot of the morning band');
select is(public.slot_price('b00c0000-0000-4000-8000-000000000001', (select v from _t where k = 'mon') + interval '16 hours'), 120000, 'band boundary: 16:00 is the evening price');
select is(public.slot_price('b00c0000-0000-4000-8000-000000000001', (select v from _t where k = 'sat') + interval '18 hours'), 100000, 'weekend flat price');
select is(public.slot_price('b00c0000-0000-4000-8000-000000000003', (select v from _t where k = 'mon') + interval '18 hours'), 150000, 'HCM venue 25% dearer');
select is(public.slot_price('b00c0000-0000-4000-8000-000000000001', (select v from _t where k = 'mon') + interval '23 hours'), null, 'no band -> no price');

-- ===== availability (anon can read the grid, nobody sees who booked) =====
set local role anon;
select is((select count(*)::int from public.court_availability('b00c0000-0000-4000-8000-000000000001', ((select v from _t where k = 'mon') at time zone 'Asia/Ho_Chi_Minh')::date)), 48, 'grid: 3 units x 16 one-hour slots');
select throws_ok($$select count(*) from public.court_bookings$$, '42501', null, 'anon has no access to bookings');
select is((select count(*)::int from public.court_units where court_id = 'b00c0000-0000-4000-8000-000000000001'), 3, 'anon reads the active units of a published venue');
select cmp_ok((select count(*)::int from public.court_price_rules where court_id = 'b00c0000-0000-4000-8000-000000000001'), '>=', 3, 'anon reads the price bands');
reset role;

-- ===== player books: hold -> confirm =====
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
insert into _ids select 'b1', public.book_court('b00d0000-0000-4000-8000-000000000011', (select v from _t where k = 'mon') + interval '16 hours', (select v from _t where k = 'mon') + interval '18 hours');
select is((select price_vnd from public.court_bookings where id = (select v from _ids where k = 'b1')), 240000, 'two evening slots = 2 x 120,000');
select is((select status from public.court_bookings where id = (select v from _ids where k = 'b1')), 'held', 'new booking is a hold');
select is((select state from public.court_availability('b00c0000-0000-4000-8000-000000000001', ((select v from _t where k = 'mon') at time zone 'Asia/Ho_Chi_Minh')::date)
   where unit_id = 'b00d0000-0000-4000-8000-000000000011' and slot_start = (select v from _t where k = 'mon') + interval '16 hours'), 'mine', 'grid shows my hold as mine');

select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}', true);
select is((select state from public.court_availability('b00c0000-0000-4000-8000-000000000001', ((select v from _t where k = 'mon') at time zone 'Asia/Ho_Chi_Minh')::date)
   where unit_id = 'b00d0000-0000-4000-8000-000000000011' and slot_start = (select v from _t where k = 'mon') + interval '16 hours'), 'taken', 'grid shows it as taken for others');
select throws_ok($$select public.book_court('b00d0000-0000-4000-8000-000000000011', (select v from _t where k = 'mon') + interval '17 hours', (select v from _t where k = 'mon') + interval '18 hours')$$,
  'P0409', 'slot_taken', 'overlapping slot is refused');
select is((select count(*)::int from public.court_bookings where user_id is distinct from '22222222-2222-4222-8222-222222222222'), 0, 'player2 sees only their own bookings');
select throws_ok($$select public.confirm_booking((select v from _ids where k = 'b1'), 'cash')$$, 'P0002', 'not_found', 'cannot confirm someone else''s hold');
select throws_ok($$select public.cancel_booking((select v from _ids where k = 'b1'))$$, 'P0002', 'not_found', 'cannot cancel someone else''s booking');

-- validation
select throws_ok($$select public.book_court('b00d0000-0000-4000-8000-000000000012', (select v from _t where k = 'mon') + interval '16 hours 30 minutes', (select v from _t where k = 'mon') + interval '17 hours 30 minutes')$$,
  'P0422', 'not_open', 'start not on the slot grid');
select throws_ok($$select public.book_court('b00d0000-0000-4000-8000-000000000012', (select v from _t where k = 'mon') + interval '21 hours', (select v from _t where k = 'mon') + interval '23 hours')$$,
  'P0422', 'not_open', 'ends after closing');
select throws_ok($$select public.book_court('b00d0000-0000-4000-8000-000000000012', (select v from _t where k = 'mon') + interval '6 hours', (select v from _t where k = 'mon') + interval '11 hours')$$,
  'P0422', 'too_long', 'more than 4 slots');
select throws_ok($$select public.book_court('b00d0000-0000-4000-8000-000000000012', now() - interval '2 hours', now() - interval '1 hour')$$,
  'P0422', 'in_past', 'past slot');

-- confirm
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
select lives_ok($$select public.confirm_booking((select v from _ids where k = 'b1'), 'vietqr')$$, 'player confirms with VietQR');
select is((select count(*)::int from public.booking_payment_info((select v from _ids where k = 'b1'))), 1, 'payer gets the QR account info');
select lives_ok($$select public.mark_transferred((select v from _ids where k = 'b1'))$$, 'I have transferred');
reset role;
select is((select count(*)::int from public.notifications where user_id = '11111111-1111-4111-8111-111111111111' and type = 'booking' and data ->> 'event' = 'booking_confirmed'), 1, 'player gets a booking_confirmed notification');
select is((select count(*)::int from public.notifications where user_id = '77777777-7777-4777-8777-777777777777' and data ->> 'event' in ('booking_received', 'booking_transferred')), 2, 'owner is notified of the booking and the transfer');

-- ===== cancel cutoff (6 h) =====
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
-- A booking starting in 3 hours cannot be cancelled once confirmed; inserted directly because the grid only offers whole slots.
reset role;
insert into _ids select 'soon', gen_random_uuid();
insert into public.court_bookings (id, court_id, court_unit_id, user_id, starts_at, ends_at, status, payment_method, price_vnd)
select (select v from _ids where k = 'soon'), court_id, id, '11111111-1111-4111-8111-111111111111', now() + interval '3 hours', now() + interval '4 hours', 'confirmed', 'cash', 70000
from public.court_units where id = 'b00d0000-0000-4000-8000-000000000013';
insert into _ids select 'far', gen_random_uuid();
insert into public.court_bookings (id, court_id, court_unit_id, user_id, starts_at, ends_at, status, payment_method, price_vnd)
select (select v from _ids where k = 'far'), court_id, id, '11111111-1111-4111-8111-111111111111', now() + interval '2 days', now() + interval '2 days 1 hour', 'confirmed', 'cash', 70000
from public.court_units where id = 'b00d0000-0000-4000-8000-000000000013';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
select throws_ok($$select public.cancel_booking((select v from _ids where k = 'soon'))$$, 'P0409', 'cancel_after_cutoff', 'cancelling inside the cutoff is refused');
select lives_ok($$select public.cancel_booking((select v from _ids where k = 'far'))$$, 'cancelling before the cutoff works');
select is((select count(*)::int from public.court_bookings where id = (select v from _ids where k = 'far') and status = 'cancelled'), 1, 'cancelled row kept');
reset role;
select is((select count(*)::int from public.notifications where user_id = '11111111-1111-4111-8111-111111111111' and data ->> 'event' = 'booking_cancelled'), 1, 'cancel notifies the player');

-- ===== hold expiry frees the slot =====
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}', true);
insert into _ids select 'h2', public.book_court('b00d0000-0000-4000-8000-000000000012', (select v from _t where k = 'sat') + interval '9 hours', (select v from _t where k = 'sat') + interval '10 hours');
reset role;
update public.court_bookings set hold_expires_at = now() - interval '1 minute' where id = (select v from _ids where k = 'h2');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
select is((select state from public.court_availability('b00c0000-0000-4000-8000-000000000001', ((select v from _t where k = 'sat') at time zone 'Asia/Ho_Chi_Minh')::date)
   where unit_id = 'b00d0000-0000-4000-8000-000000000012' and slot_start = (select v from _t where k = 'sat') + interval '9 hours'), 'free', 'expired hold reads as free');
select lives_ok($$select public.book_court('b00d0000-0000-4000-8000-000000000012', (select v from _t where k = 'sat') + interval '9 hours', (select v from _t where k = 'sat') + interval '10 hours')$$, 'expired hold no longer blocks a new booking');
reset role;
select is((select cancel_reason from public.court_bookings where id = (select v from _ids where k = 'h2')), 'hold_expired', 'expired hold was released');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}', true);
select throws_ok($$select public.confirm_booking((select v from _ids where k = 'h2'), 'cash')$$, 'P0409', 'invalid_state', 'cannot confirm a released hold');

-- ===== owner: RLS, admin RPCs =====
select set_config('request.jwt.claims', '{"sub":"77777777-7777-4777-8777-777777777777","role":"authenticated"}', true);
select cmp_ok((select count(*)::int from public.court_bookings), '>=', 6, 'owner sees bookings of their venues');
select is((select count(*)::int from public.court_bookings where court_id not in (select id from public.courts where owner_id = '77777777-7777-4777-8777-777777777777')), 0, 'owner sees only their own venues'' bookings');
select is((select count(*)::int from public.court_payment_accounts), 3, 'owner reads their payment accounts');
select lives_ok($$select public.owner_confirm_payment((select v from _ids where k = 'b1'))$$, 'owner confirms the transfer');
select lives_ok($$select public.owner_save_unit('b00c0000-0000-4000-8000-000000000002', null, 'Sân 9', true)$$, 'owner adds a unit');
select lives_ok($$select public.owner_set_price_rules('b00c0000-0000-4000-8000-000000000002', '[{"days":[1,2,3,4,5],"start":"06:00","end":"22:00","price":90000}]'::jsonb)$$, 'owner replaces price bands');
select throws_ok($$select public.owner_set_price_rules('b00c0000-0000-4000-8000-000000000002', '[{"days":[1],"start":"06:00","end":"12:00","price":90000},{"days":[1],"start":"11:00","end":"15:00","price":80000}]'::jsonb)$$,
  'P0409', 'rules_overlap', 'overlapping bands are refused');
select is((select count(*)::int from public.court_price_rules where court_id = 'b00c0000-0000-4000-8000-000000000002'), 5, 'failed replace rolled back the previous bands');
select throws_ok($$select public.owner_block_slot('b00d0000-0000-4000-8000-000000000011', (select v from _t where k = 'mon') + interval '16 hours', (select v from _t where k = 'mon') + interval '17 hours', 'x')$$,
  'P0409', 'slot_taken', 'cannot block over a confirmed booking');
select lives_ok($$select public.owner_block_slot('b00d0000-0000-4000-8000-000000000012', (select v from _t where k = 'mon') + interval '8 hours', (select v from _t where k = 'mon') + interval '10 hours', 'net repair')$$, 'owner blocks a unit for maintenance');
select throws_ok($$select public.book_court('b00d0000-0000-4000-8000-000000000012', (select v from _t where k = 'mon') + interval '9 hours', (select v from _t where k = 'mon') + interval '10 hours')$$,
  'P0409', 'slot_taken', 'blocked slots cannot be booked');
select lives_ok($$select public.owner_cancel_booking((select v from _ids where k = 'b1'))$$, 'owner cancels a booking');
select is((select count(*)::int from public.owner_bookings('b00c0000-0000-4000-8000-000000000001', now() - interval '3 days', now() + interval '30 days')), (select count(*)::int from public.court_bookings where court_id = 'b00c0000-0000-4000-8000-000000000001' and starts_at < now() + interval '30 days' and ends_at > now() - interval '3 days' and status <> 'cancelled' and not (status = 'held' and hold_expires_at <= now())), 'calendar lists live bookings');

-- A non-owner (and the other venue's owner) is refused on every owner RPC.
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
select throws_ok($$select public.owner_save_unit('b00c0000-0000-4000-8000-000000000001', null, 'x', true)$$, '42501', 'not_allowed', 'non-owner cannot add units');
select throws_ok($$select public.owner_block_slot('b00d0000-0000-4000-8000-000000000011', now() + interval '1 day', now() + interval '2 days', null)$$, '42501', 'not_allowed', 'non-owner cannot block');
select is((select count(*)::int from public.court_payment_accounts), 0, 'non-owner cannot read payment accounts');
select throws_ok($$insert into public.court_bookings (court_id, court_unit_id, starts_at, ends_at, status) values ('b00c0000-0000-4000-8000-000000000001', 'b00d0000-0000-4000-8000-000000000011', now(), now() + interval '1 hour', 'blocked')$$,
  '42501', null, 'no direct writes to bookings');

select * from finish();
rollback;
