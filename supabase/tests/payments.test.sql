begin;
select plan(61);

-- ITA-37 mock payments. player1 = 1111, player2 = 2222, owner = 7777, admin = 3333. Venue 1 = b00c...01, units 12/13.
create temp table _ids (k text primary key, v uuid);
grant select, insert, update on _ids to authenticated, anon, service_role;
create temp table _t (k text primary key, v timestamptz);
grant select, insert, update on _t to authenticated, anon, service_role;
insert into _t select 'mon', ((((now() at time zone 'Asia/Ho_Chi_Minh')::date + 15) + ((8 - extract(isodow from (now() at time zone 'Asia/Ho_Chi_Minh')::date + 15)::int) % 7))::timestamp at time zone 'Asia/Ho_Chi_Minh');

-- ===== seed =====
select is((select count(*)::int from public.payments where idempotency_key like 'seed-payment-%'), 5, 'seed: five payments');
select is((select count(*)::int from public.payments where idempotency_key like 'seed-payment-%' and status = 'succeeded'), 3, 'seed: three succeeded (two full, one deposit)');
select is((select count(*)::int from public.payments where idempotency_key like 'seed-payment-%' and status in ('refunded', 'failed')), 2, 'seed: one refunded and one failed');
select is((select count(*)::int from public.payments where idempotency_key like 'seed-payment-%' and status = 'succeeded' and type = 'deposit'), 1, 'seed: one deposit');

-- ===== start payment =====
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
insert into _ids select 'b1', public.book_court('b00d0000-0000-4000-8000-000000000012', (select v from _t where k = 'mon') + interval '7 hours', (select v from _t where k = 'mon') + interval '8 hours');
insert into _ids select 'p1', '0a0a0000-0000-4000-8000-000000000001';
select is((select amount_vnd from public.start_online_payment((select v from _ids where k = 'p1'), (select v from _ids where k = 'b1'), 'deposit', 'idem-key-0001')), 21000, 'deposit = 30% of 70,000');
select is((select status from public.payments where id = (select v from _ids where k = 'p1')), 'pending', 'new payment is pending');
select is((select provider_ref from public.payments where id = (select v from _ids where k = 'p1')), 'mock_0a0a0000-0000-4000-8000-000000000001', 'provider ref derives from the id');
select is((select id from public.start_online_payment((select v from _ids where k = 'p1'), (select v from _ids where k = 'b1'), 'deposit', 'idem-key-0001')), (select v from _ids where k = 'p1'), 'same idempotency key returns the same payment');
select is((select count(*)::int from public.payments where booking_id = (select v from _ids where k = 'b1')), 1, '... and creates no second row');
select throws_ok($$select public.start_online_payment('0a0a0000-0000-4000-8000-000000000009', (select v from _ids where k = 'b1'), 'half', 'idem-key-0002')$$, 'P0422', 'invalid_input', 'unknown payment type refused');
select throws_ok($$select public.start_online_payment('0a0a0000-0000-4000-8000-000000000009', (select v from _ids where k = 'b1'), 'full', 'short')$$, 'P0422', 'invalid_input', 'short idempotency key refused');
select is((select status from public.payments where id = (select v from _ids where k = 'p1')) , 'pending', 'still pending');

-- switching to full supersedes the pending deposit
insert into _ids select 'p2', '0a0a0000-0000-4000-8000-000000000002';
select is((select amount_vnd from public.start_online_payment((select v from _ids where k = 'p2'), (select v from _ids where k = 'b1'), 'full', 'idem-key-0003')), 70000, 'full = booking price');
select is((select status from public.payments where id = (select v from _ids where k = 'p1')), 'cancelled', 'earlier pending payment superseded');

-- other users cannot start or read
select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}', true);
select throws_ok($$select public.start_online_payment('0a0a0000-0000-4000-8000-000000000008', (select v from _ids where k = 'b1'), 'full', 'idem-key-0004')$$, 'P0002', 'not_found', 'cannot pay for someone else''s booking');
select is((select count(*)::int from public.payments where id in (select v from _ids where k in ('p1', 'p2'))), 0, 'RLS: other players cannot read the payment');
select throws_ok($$select public.apply_payment_event('mock_0a0a0000-0000-4000-8000-000000000002', 'evt-forged-0001', 'succeeded', '{}')$$, '42501', null, 'signed-in users cannot call the webhook RPC');
select throws_ok($$insert into public.payments (id, booking_id, court_id, user_id, amount_vnd, type, provider_ref, idempotency_key) values (gen_random_uuid(), (select v from _ids where k = 'b1'), 'b00c0000-0000-4000-8000-000000000001', '22222222-2222-4222-8222-222222222222', 1000, 'full', 'x', 'idem-key-0005')$$, '42501', null, 'no direct inserts');
set local role anon;
select is((select count(*)::int from public.get_checkout((select v from _ids where k = 'p2'))), 1, 'anon can open the checkout summary by id');
select is((select amount_vnd from public.get_checkout((select v from _ids where k = 'p2'))), 70000, 'checkout shows the amount');
select throws_ok($$select count(*) from public.payments$$, '42501', null, 'anon cannot read payments');
reset role;

-- ===== webhook: success, replay, late contradicting event =====
set local role service_role;
select is(public.apply_payment_event('mock_0a0a0000-0000-4000-8000-000000000002', 'evt-success-0001', 'succeeded', '{"src":"test"}'), 'applied', 'success event applied');
select is(public.apply_payment_event('mock_0a0a0000-0000-4000-8000-000000000002', 'evt-success-0001', 'succeeded', '{"src":"test"}'), 'duplicate', 'replay is a duplicate');
select is(public.apply_payment_event('mock_0a0a0000-0000-4000-8000-000000000002', 'evt-fail-0001', 'failed', '{}'), 'ignored', 'a later contradicting event is ignored');
select is(public.apply_payment_event('mock_nope', 'evt-unknown-01', 'succeeded', '{}'), 'unknown_payment', 'unknown provider ref');
reset role;
select is((select status from public.payments where id = (select v from _ids where k = 'p2')), 'succeeded', 'payment stayed succeeded');
select is((select status || '/' || payment_method || '/' || payment_status from public.court_bookings where id = (select v from _ids where k = 'b1')), 'confirmed/online/paid', 'booking confirmed, paid online');
select is((select count(*)::int from public.payment_events where payment_id = (select v from _ids where k = 'p2') and event_id like 'evt-%'), 2, 'audit: success + the ignored one; the replay added nothing');
select is((select count(*)::int from public.notifications where user_id = '11111111-1111-4111-8111-111111111111' and data ->> 'event' = 'booking_confirmed'), 1, 'player notified once');

-- ===== failure / cancel release the slot =====
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
insert into _ids select 'b2', public.book_court('b00d0000-0000-4000-8000-000000000012', (select v from _t where k = 'mon') + interval '9 hours', (select v from _t where k = 'mon') + interval '10 hours');
select lives_ok($$select public.start_online_payment('0a0a0000-0000-4000-8000-000000000003', (select v from _ids where k = 'b2'), 'full', 'idem-key-0006')$$, 'second booking, pending payment');
reset role;
set local role service_role;
select is(public.apply_payment_event('mock_0a0a0000-0000-4000-8000-000000000003', 'evt-fail-0002', 'failed', '{}'), 'applied', 'failure applied');
select is(public.apply_payment_event('mock_0a0a0000-0000-4000-8000-000000000003', 'evt-fail-0002', 'failed', '{}'), 'duplicate', 'failure replay is a duplicate');
reset role;
select is((select status || '/' || cancel_reason from public.court_bookings where id = (select v from _ids where k = 'b2')), 'cancelled/payment_failed', 'failed payment releases the booking');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}', true);
select lives_ok($$select public.book_court('b00d0000-0000-4000-8000-000000000012', (select v from _t where k = 'mon') + interval '9 hours', (select v from _t where k = 'mon') + interval '10 hours')$$, 'the slot is free again for someone else');
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
insert into _ids select 'b3', public.book_court('b00d0000-0000-4000-8000-000000000013', (select v from _t where k = 'mon') + interval '9 hours', (select v from _t where k = 'mon') + interval '10 hours');
select lives_ok($$select public.start_online_payment('0a0a0000-0000-4000-8000-000000000004', (select v from _ids where k = 'b3'), 'full', 'idem-key-0007')$$, 'third booking, pending payment');
reset role;
set local role service_role;
select is(public.apply_payment_event('mock_0a0a0000-0000-4000-8000-000000000004', 'evt-cancel-0001', 'cancelled', '{}'), 'applied', 'user-cancel event applied');
reset role;
select is((select status || '/' || cancel_reason from public.court_bookings where id = (select v from _ids where k = 'b3')), 'cancelled/payment_cancelled', 'cancelled payment releases the booking');
select is((select status from public.payments where id = '0a0a0000-0000-4000-8000-000000000004'), 'cancelled', 'payment cancelled');

-- player releases a hold with a pending payment: payment is cancelled
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
insert into _ids select 'b4', public.book_court('b00d0000-0000-4000-8000-000000000013', (select v from _t where k = 'mon') + interval '11 hours', (select v from _t where k = 'mon') + interval '12 hours');
select lives_ok($$select public.start_online_payment('0a0a0000-0000-4000-8000-000000000005', (select v from _ids where k = 'b4'), 'full', 'idem-key-0008')$$, 'fourth booking, pending payment');
select lives_ok($$select public.cancel_booking((select v from _ids where k = 'b4'))$$, 'player releases the hold');
reset role;
select is((select status from public.payments where id = '0a0a0000-0000-4000-8000-000000000005'), 'cancelled', 'pending payment cancelled with the hold');

-- ===== refund on cancel (paid booking, before the cutoff) =====
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
select lives_ok($$select public.cancel_booking((select v from _ids where k = 'b1'))$$, 'player cancels the paid booking');
reset role;
select is((select status || '/' || refund_amount_vnd from public.payments where id = (select v from _ids where k = 'p2')), 'refunded/70000', 'paid in full -> refunded in full');
select is((select count(*)::int from public.notifications where user_id = '11111111-1111-4111-8111-111111111111' and data ->> 'event' = 'booking_refunded'), 1, 'player notified of the refund');
select throws_ok($$select public.refund_payment_internal((select v from _ids where k = 'p2'), 1000, 'x', null)$$, 'P0409', 'invalid_state', 'a refunded payment cannot be refunded again');

-- inside the cutoff: cancel refused, payment untouched
insert into _ids select 'soon', gen_random_uuid();
insert into public.court_bookings (id, court_id, court_unit_id, user_id, starts_at, ends_at, status, payment_method, payment_status, price_vnd)
select (select v from _ids where k = 'soon'), court_id, id, '11111111-1111-4111-8111-111111111111', now() + interval '3 hours', now() + interval '4 hours', 'confirmed', 'online', 'paid', 70000
from public.court_units where id = 'b00d0000-0000-4000-8000-000000000013';
insert into public.payments (id, booking_id, court_id, user_id, amount_vnd, type, status, provider_ref, idempotency_key, succeeded_at)
values ('0a0a0000-0000-4000-8000-000000000006', (select v from _ids where k = 'soon'), 'b00c0000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 70000, 'full', 'succeeded', 'mock_0a0a0000-0000-4000-8000-000000000006', 'idem-key-0009', now());
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
select throws_ok($$select public.cancel_booking((select v from _ids where k = 'soon'))$$, 'P0409', 'cancel_after_cutoff', 'no cancel (and no refund) inside the cutoff');
select throws_ok($$select public.owner_refund_payment('0a0a0000-0000-4000-8000-000000000006', 1000)$$, '42501', 'not_allowed', 'a player cannot refund');
select set_config('request.jwt.claims', '{"sub":"77777777-7777-4777-8777-777777777777","role":"authenticated"}', true);
select throws_ok($$select public.owner_refund_payment('0a0a0000-0000-4000-8000-000000000006', 70001)$$, 'P0422', 'invalid_input', 'refund above the paid amount refused');
select lives_ok($$select public.owner_refund_payment('0a0a0000-0000-4000-8000-000000000006', 30000)$$, 'owner issues a manual partial refund');
reset role;
select is((select status || '/' || refund_amount_vnd from public.payments where id = '0a0a0000-0000-4000-8000-000000000006'), 'refunded/30000', 'manual refund recorded');

-- ===== late success on a released hold =====
insert into _ids select 'late', gen_random_uuid();
insert into public.court_bookings (id, court_id, court_unit_id, user_id, starts_at, ends_at, status, price_vnd, hold_expires_at)
select (select v from _ids where k = 'late'), court_id, id, '11111111-1111-4111-8111-111111111111', (select v from _t where k = 'mon') + interval '13 hours', (select v from _t where k = 'mon') + interval '14 hours', 'held', 70000, now() + interval '5 minutes'
from public.court_units where id = 'b00d0000-0000-4000-8000-000000000013';
insert into public.payments (id, booking_id, court_id, user_id, amount_vnd, type, provider_ref, idempotency_key)
values ('0a0a0000-0000-4000-8000-000000000007', (select v from _ids where k = 'late'), 'b00c0000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 70000, 'full', 'mock_0a0a0000-0000-4000-8000-000000000007', 'idem-key-0010');
update public.court_bookings set hold_expires_at = now() - interval '1 minute' where id = (select v from _ids where k = 'late');
select public.release_expired_holds();
set local role service_role;
select is(public.apply_payment_event('mock_0a0a0000-0000-4000-8000-000000000007', 'evt-late-0001', 'succeeded', '{}'), 'applied', 'late success on an expired hold is applied');
reset role;
select is((select status from public.court_bookings where id = (select v from _ids where k = 'late')), 'confirmed', 'slot still free: the booking is revived');

insert into _ids select 'late2', gen_random_uuid();
insert into public.court_bookings (id, court_id, court_unit_id, user_id, starts_at, ends_at, status, price_vnd, cancel_reason, cancelled_at)
select (select v from _ids where k = 'late2'), court_id, id, '11111111-1111-4111-8111-111111111111', (select v from _t where k = 'mon') + interval '15 hours', (select v from _t where k = 'mon') + interval '16 hours', 'cancelled', 70000, 'hold_expired', now()
from public.court_units where id = 'b00d0000-0000-4000-8000-000000000013';
insert into public.court_bookings (court_id, court_unit_id, user_id, starts_at, ends_at, status, price_vnd, payment_method)
select court_id, id, '22222222-2222-4222-8222-222222222222', (select v from _t where k = 'mon') + interval '15 hours', (select v from _t where k = 'mon') + interval '16 hours', 'confirmed', 70000, 'cash'
from public.court_units where id = 'b00d0000-0000-4000-8000-000000000013';
insert into public.payments (id, booking_id, court_id, user_id, amount_vnd, type, provider_ref, idempotency_key)
values ('0a0a0000-0000-4000-8000-000000000008', (select v from _ids where k = 'late2'), 'b00c0000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 70000, 'full', 'mock_0a0a0000-0000-4000-8000-000000000008', 'idem-key-0011');
set local role service_role;
select is(public.apply_payment_event('mock_0a0a0000-0000-4000-8000-000000000008', 'evt-late-0002', 'succeeded', '{}'), 'applied', 'late success, slot re-booked: event applied');
reset role;
select is((select status || '/' || refund_reason from public.payments where id = '0a0a0000-0000-4000-8000-000000000008'), 'refunded/slot_unavailable', '... and the money goes back automatically');
select is((select status from public.court_bookings where id = (select v from _ids where k = 'late2')), 'cancelled', 'the lost booking stays cancelled');

-- ===== reconciliation =====
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"77777777-7777-4777-8777-777777777777","role":"authenticated"}', true);
select is((select coalesce(sum(payments), 0)::int from public.reconciliation_summary(null, now() - interval '30 days', now() + interval '1 day')),
          (select count(*)::int from public.payments where created_at >= now() - interval '30 days'), 'owner: summary counts match the table');
select is((select coalesce(sum(net_vnd), 0)::bigint from public.reconciliation_summary(null, now() - interval '30 days', now() + interval '1 day')),
          (select coalesce(sum(case status when 'succeeded' then amount_vnd when 'refunded' then amount_vnd - refund_amount_vnd else 0 end), 0)::bigint from public.payments where created_at >= now() - interval '30 days'), 'owner: net total matches the table');
select is((select coalesce(sum(refunded_vnd), 0)::bigint from public.reconciliation_summary(null, now() - interval '30 days', now() + interval '1 day')),
          (select coalesce(sum(refund_amount_vnd), 0)::bigint from public.payments where created_at >= now() - interval '30 days'), 'owner: refunded total matches the table (incl. the refunds above)');
select cmp_ok((select count(*)::int from public.reconciliation(null, now() - interval '30 days', now() + interval '1 day') where status = 'refunded'), '>=', 4, 'refunds are listed');
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
select throws_ok($$select * from public.reconciliation(null, now() - interval '30 days', now())$$, '42501', 'not_allowed', 'players cannot run reconciliation');
select set_config('request.jwt.claims', '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}', true);
select cmp_ok((select count(*)::int from public.reconciliation(null, now() - interval '30 days', now() + interval '1 day')), '>=', 5, 'admin sees all payments');
reset role;

select * from finish();
rollback;
