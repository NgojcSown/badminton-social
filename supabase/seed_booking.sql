-- Booking seed (ITA-36): three bookable sample venues (Hà Nội x2, TP.HCM x1) owned by owner@test.local, each with
-- units, weekday/weekend price bands, a sample VietQR account and bookings spread around "today" so the grid is not empty.
-- Everything is relative to the local (Asia/Ho_Chi_Minh) day of `pnpm db:reset`. Runs after seed_r1.sql (owner account).
insert into public.courts
  (id, name, address, province_code, district_code, lat, lng, opening_hours, price_min_vnd, price_max_vnd, phone, court_count,
   status, is_sample, owner_id, booking_enabled, slot_minutes, cancel_cutoff_hours)
select v.id::uuid, v.name, v.address, v.prov, v.dist, v.lat, v.lng,
  '{"mon":{"open":"06:00","close":"22:00"},"tue":{"open":"06:00","close":"22:00"},"wed":{"open":"06:00","close":"22:00"},"thu":{"open":"06:00","close":"22:00"},"fri":{"open":"06:00","close":"22:00"},"sat":{"open":"06:00","close":"22:00"},"sun":{"open":"06:00","close":"22:00"}}'::jsonb,
  70000, v.pmax, v.phone, v.units, 'published', true, '77777777-7777-4777-8777-777777777777', true, 60, 6
from (values
  ('b00c0000-0000-4000-8000-000000000001', 'Demo · Sân Cầu Lông Cầu Giấy', '15 Trần Thái Tông, Cầu Giấy', '01', '005', 21.0361, 105.7877, 120000, '0900 100 001', 3),
  ('b00c0000-0000-4000-8000-000000000002', 'Demo · CLB Cầu Lông Đống Đa', '88 Tây Sơn, Đống Đa', '01', '006', 21.0142, 105.8234, 120000, '0900 100 002', 2),
  ('b00c0000-0000-4000-8000-000000000003', 'Demo · Sân Cầu Lông Quận 1', '120 Nguyễn Thị Minh Khai, Quận 1', '79', '760', 10.7723, 106.7059, 150000, '0900 100 003', 3)
) v (id, name, address, prov, dist, lat, lng, pmax, phone, units);

insert into public.court_units (id, court_id, name)
select ('b00d0000-0000-4000-8000-0000000000' || lpad((c.n * 10 + u.n)::text, 2, '0'))::uuid, ('b00c0000-0000-4000-8000-00000000000' || c.n)::uuid,
       'Sân ' || u.n
from generate_series(1, 3) c (n)
join generate_series(1, 3) u (n) on u.n <= case c.n when 2 then 2 else 3 end;

-- Weekdays (Mon-Fri): 06-16h 70k/h, 16-22h 120k/h. Weekend: 06-22h 100k/h. HCM is 25% dearer.
insert into public.court_price_rules (court_id, dow, start_min, end_min, price_vnd)
select c.id, d.dow, b.s, b.e, (b.p * case when c.province_code = '79' then 1.25 else 1 end)::int
from public.courts c
cross join generate_series(1, 7) d (dow)
cross join lateral (
  values (360, 960, 70000, d.dow <= 5), (960, 1320, 120000, d.dow <= 5), (360, 1320, 100000, d.dow > 5)
) b (s, e, p, ok)
where c.owner_id = '77777777-7777-4777-8777-777777777777' and b.ok;

insert into public.court_payment_accounts (court_id, bank_bin, account_no, account_name)
select id, '970436', '0011004000000', 'CLB SAN CAU LONG DEMO'
from public.courts where owner_id = '77777777-7777-4777-8777-777777777777';

do $$
declare
  d0 timestamptz := (now() at time zone 'Asia/Ho_Chi_Minh')::date::timestamp at time zone 'Asia/Ho_Chi_Minh';
  court uuid := 'b00c0000-0000-4000-8000-000000000001';
  u1 uuid := 'b00d0000-0000-4000-8000-000000000011';
  u2 uuid := 'b00d0000-0000-4000-8000-000000000012';
  u3 uuid := 'b00d0000-0000-4000-8000-000000000013';
  hcm uuid := 'b00d0000-0000-4000-8000-000000000031';
  p1 uuid := '11111111-1111-4111-8111-111111111111';
  p2 uuid := '22222222-2222-4222-8222-222222222222';
  p3 uuid := '44444444-4444-4444-8444-444444444444';
  rec record;
begin
  for rec in
    select * from (values
      -- unit, user, day offset, start hour, hours, status, method, payment, note
      (u1, p1, 1, 18, 1, 'confirmed', 'cash',   'unpaid',      null),
      (u1, p2, 1, 19, 2, 'confirmed', 'vietqr', 'transferred', null),
      (u2, p3, 1, 18, 1, 'confirmed', 'vietqr', 'paid',        null),
      (u2, p1, 2, 17, 2, 'confirmed', 'cash',   'unpaid',      null),
      (u1, p2, 3, 8,  1, 'confirmed', 'cash',   'unpaid',      null),
      (u1, p1, -1, 18, 1, 'completed', 'cash',  'paid',        null),
      (u3, p3, -2, 19, 1, 'no_show',  'cash',   'unpaid',      null),
      (u1, p3, 2, 9, 1, 'cancelled', 'cash',    'unpaid',      null),
      (hcm, p1, 1, 18, 1, 'confirmed', 'cash',  'unpaid',      null),
      (u3, null, 1, 10, 2, 'blocked', null,     'unpaid',      'Bảo trì lưới')
    ) t (unit, usr, off, hr, hrs, st, pm, ps, note)
  loop
    insert into public.court_bookings (court_id, court_unit_id, user_id, starts_at, ends_at, status, payment_method, payment_status,
                                       price_vnd, note, cancel_reason, cancelled_at, created_at)
    select cu.court_id, rec.unit, rec.usr,
      d0 + make_interval(days => rec.off, hours => rec.hr), d0 + make_interval(days => rec.off, hours => rec.hr + rec.hrs),
      rec.st, rec.pm, rec.ps,
      case when rec.st = 'blocked' then 0 else
        (select sum(public.slot_price(cu.court_id, d0 + make_interval(days => rec.off, hours => rec.hr + h))) from generate_series(0, rec.hrs - 1) h) end,
      rec.note, case when rec.st = 'cancelled' then 'player' end, case when rec.st = 'cancelled' then now() end, now() - interval '1 day'
    from public.court_units cu where cu.id = rec.unit;
  end loop;
end $$;

-- Mock online payments (ITA-37): succeeded (full + deposit), refunded, failed. Sandbox data only.
do $$
declare
  d0 timestamptz := (now() at time zone 'Asia/Ho_Chi_Minh')::date::timestamp at time zone 'Asia/Ho_Chi_Minh';
  court uuid := 'b00c0000-0000-4000-8000-000000000001';
  u2 uuid := 'b00d0000-0000-4000-8000-000000000012';
  u3 uuid := 'b00d0000-0000-4000-8000-000000000013';
  rec record;
  price integer;
begin
  for rec in
    select * from (values
      -- n, unit, user, day offset, hour, booking status, booking payment_status, cancel_reason, payment type, payment status
      (1, u2, '11111111-1111-4111-8111-111111111111', 4, 18, 'confirmed', 'paid',    null,             'full',    'succeeded'),
      (2, u3, '22222222-2222-4222-8222-222222222222', 4, 19, 'confirmed', 'partial', null,             'deposit', 'succeeded'),
      (3, u2, '44444444-4444-4444-8444-444444444444', 5, 18, 'cancelled', 'unpaid',  'player',         'full',    'refunded'),
      (4, u3, '11111111-1111-4111-8111-111111111111', 5, 17, 'cancelled', 'unpaid',  'payment_failed', 'full',    'failed'),
      (5, u2, '22222222-2222-4222-8222-222222222222', -3, 18, 'completed', 'paid',   null,             'full',    'succeeded')
    ) t (n, unit, usr, off, hr, bst, bps, cr, ptype, pst)
  loop
    price := public.slot_price(court, d0 + make_interval(days => rec.off, hours => rec.hr));
    insert into public.court_bookings (id, court_id, court_unit_id, user_id, starts_at, ends_at, status, payment_method, payment_status,
                                       price_vnd, cancel_reason, cancelled_at, created_at)
    values (('b00b0000-0000-4000-8000-00000000000' || rec.n)::uuid, court, rec.unit, rec.usr::uuid,
      d0 + make_interval(days => rec.off, hours => rec.hr), d0 + make_interval(days => rec.off, hours => rec.hr + 1),
      rec.bst, 'online', rec.bps, price, rec.cr, case when rec.bst = 'cancelled' then now() end, now() - interval '2 days');
    insert into public.payments (id, booking_id, court_id, user_id, amount_vnd, type, status, provider_ref, idempotency_key,
                                 refund_amount_vnd, refund_reason, succeeded_at, refunded_at, created_at)
    values (('b00e0000-0000-4000-8000-00000000000' || rec.n)::uuid, ('b00b0000-0000-4000-8000-00000000000' || rec.n)::uuid, court, rec.usr::uuid,
      case rec.ptype when 'full' then price else round(price * 0.3)::integer end, rec.ptype, rec.pst,
      'mock_b00e0000-0000-4000-8000-00000000000' || rec.n, 'seed-payment-' || rec.n,
      case when rec.pst = 'refunded' then price else 0 end, case when rec.pst = 'refunded' then 'booking_cancelled' end,
      case when rec.pst in ('succeeded', 'refunded') then now() - interval '2 days' end,
      case when rec.pst = 'refunded' then now() - interval '1 day' end, now() - interval '2 days');
  end loop;
end $$;
