-- R3 (ITA-36): court booking. Court units, price bands, bookings with a DB-enforced "no double booking" rule.
-- All writes go through security-definer RPCs; tables are read-only for clients (RLS: players see their own bookings,
-- owners see their venues'). Errors are raised as `raise exception '<code>'` so clients map message -> translated string:
--   slot_taken, in_past, not_open, no_price, too_long, unit_inactive, booking_disabled, too_many_holds,
--   hold_expired, invalid_state, cancel_after_cutoff, rules_overlap, invalid_input, not_found, not_allowed.

create extension if not exists btree_gist with schema extensions;

-- ===== venue settings on courts =====
alter table public.courts
  add column owner_id            uuid references public.profiles (id) on delete set null,
  add column booking_enabled     boolean not null default false,
  add column slot_minutes        integer not null default 60 check (slot_minutes in (30, 60, 90, 120)),
  add column cancel_cutoff_hours integer not null default 6 check (cancel_cutoff_hours between 0 and 72);
create index courts_owner_idx on public.courts (owner_id) where owner_id is not null;

create or replace function public.owns_court(p_court uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.courts c where c.id = p_court and c.owner_id = (select auth.uid()));
$$;
revoke all on function public.owns_court(uuid) from public;
grant execute on function public.owns_court(uuid) to anon, authenticated;

-- ===== units, price bands, payment account =====
create table public.court_units (
  id         uuid primary key default gen_random_uuid(),
  court_id   uuid not null references public.courts (id) on delete cascade,
  name       text not null check (char_length(btrim(name)) between 1 and 60),
  active     boolean not null default true,
  created_at timestamptz not null default now(),
  unique (id, court_id)
);
create index court_units_court_idx on public.court_units (court_id);

-- One row per weekday (ISO 1 = Monday .. 7 = Sunday) and band; minutes are local (Asia/Ho_Chi_Minh) minutes of the day.
-- Overlapping bands for the same venue and weekday are impossible (exclusion constraint), so a slot has one price.
create table public.court_price_rules (
  id        uuid primary key default gen_random_uuid(),
  court_id  uuid not null references public.courts (id) on delete cascade,
  dow       smallint not null check (dow between 1 and 7),
  start_min integer not null check (start_min between 0 and 1439),
  end_min   integer not null check (end_min between 1 and 1440),
  price_vnd integer not null check (price_vnd between 0 and 100000000),
  check (end_min > start_min),
  exclude using gist (court_id with =, dow with =, int4range(start_min, end_min) with &&)
);

create table public.court_payment_accounts (
  court_id     uuid primary key references public.courts (id) on delete cascade,
  bank_bin     text not null check (bank_bin ~ '^[0-9]{6}$'),
  account_no   text not null check (account_no ~ '^[0-9]{6,19}$'),
  account_name text not null check (char_length(btrim(account_name)) between 1 and 50)
);

-- ===== bookings (and maintenance blocks) =====
create table public.court_bookings (
  id                   uuid primary key default gen_random_uuid(),
  court_id             uuid not null references public.courts (id) on delete cascade,
  court_unit_id        uuid not null,
  user_id              uuid references public.profiles (id) on delete cascade,
  starts_at            timestamptz not null,
  ends_at              timestamptz not null,
  status               text not null check (status in ('held', 'confirmed', 'cancelled', 'completed', 'no_show', 'blocked')),
  payment_method       text check (payment_method in ('cash', 'vietqr')),
  payment_status       text not null default 'unpaid' check (payment_status in ('unpaid', 'transferred', 'paid')),
  price_vnd            integer not null default 0 check (price_vnd >= 0),
  hold_expires_at      timestamptz,
  note                 text check (char_length(note) <= 200),
  cancel_reason        text,
  cancelled_by         uuid references public.profiles (id) on delete set null,
  cancelled_at         timestamptz,
  created_at           timestamptz not null default now(),
  foreign key (court_unit_id, court_id) references public.court_units (id, court_id) on delete cascade,
  check (ends_at > starts_at),
  check ((status = 'blocked') = (user_id is null)),
  check (status <> 'held' or hold_expires_at is not null),
  -- The no-double-booking guarantee: two live rows for the same unit can never overlap in time.
  constraint court_bookings_no_overlap exclude using gist (
    court_unit_id with =, tstzrange(starts_at, ends_at, '[)') with &&
  ) where (status in ('held', 'confirmed', 'completed', 'no_show', 'blocked'))
);
create index court_bookings_user_idx on public.court_bookings (user_id, starts_at desc);
create index court_bookings_court_idx on public.court_bookings (court_id, starts_at);

-- ===== RLS: read only =====
alter table public.court_units enable row level security;
alter table public.court_price_rules enable row level security;
alter table public.court_payment_accounts enable row level security;
alter table public.court_bookings enable row level security;

create policy court_units_select on public.court_units
  for select to anon, authenticated using (
    (select public.owns_court(court_id))
    or (active and exists (select 1 from public.courts c where c.id = court_id and c.status = 'published'))
  );
create policy court_price_rules_select on public.court_price_rules
  for select to anon, authenticated using (
    (select public.owns_court(court_id))
    or exists (select 1 from public.courts c where c.id = court_id and c.status = 'published')
  );
create policy court_payment_accounts_select on public.court_payment_accounts
  for select to authenticated using ((select public.owns_court(court_id)));
create policy court_bookings_select on public.court_bookings
  for select to authenticated using (user_id = (select auth.uid()) or (select public.owns_court(court_id)));

revoke all on public.court_units, public.court_price_rules, public.court_payment_accounts, public.court_bookings
  from anon, authenticated;
grant select on public.court_units, public.court_price_rules to anon, authenticated;
grant select on public.court_payment_accounts, public.court_bookings to authenticated;

-- ===== notifications =====
alter table public.notifications drop constraint notifications_type_check;
alter table public.notifications add constraint notifications_type_check
  check (type in ('invite', 'session_reminder', 'comment', 'like', 'message', 'warning', 'booking'));

-- ===== helpers (internal) =====
create or replace function public.booking_err(p_code text) returns void
language plpgsql set search_path = ''
as $$
begin
  raise exception '%', p_code using errcode = case p_code
    when 'slot_taken' then 'P0409' when 'hold_expired' then 'P0409' when 'invalid_state' then 'P0409'
    when 'cancel_after_cutoff' then 'P0409' when 'rules_overlap' then 'P0409'
    when 'not_found' then 'P0002' when 'not_allowed' then '42501' else 'P0422' end;
end;
$$;
revoke all on function public.booking_err(text) from public, anon, authenticated;

create or replace function public.local_minutes(p_ts timestamptz) returns integer
language sql immutable set search_path = ''
as $$
  select (extract(hour from p_ts at time zone 'Asia/Ho_Chi_Minh') * 60
        + extract(minute from p_ts at time zone 'Asia/Ho_Chi_Minh'))::integer;
$$;

create or replace function public.local_isodow(p_ts timestamptz) returns smallint
language sql immutable set search_path = ''
as $$ select extract(isodow from p_ts at time zone 'Asia/Ho_Chi_Minh')::smallint; $$;

-- Price (VND) of the slot that starts at p_start: the band price per hour scaled by the venue's slot length.
-- Null when no band covers the slot (the slot is then not bookable).
create or replace function public.slot_price(p_court uuid, p_start timestamptz)
returns integer
language sql stable set search_path = ''
as $$
  select round(r.price_vnd::numeric * c.slot_minutes / 60)::integer
  from public.courts c
  join public.court_price_rules r on r.court_id = c.id
  where c.id = p_court
    and r.dow = public.local_isodow(p_start)
    and public.local_minutes(p_start) >= r.start_min and public.local_minutes(p_start) < r.end_min;
$$;
revoke all on function public.slot_price(uuid, timestamptz) from public, anon;
grant execute on function public.slot_price(uuid, timestamptz) to authenticated;

-- Opening window (local minutes) of the day containing p_ts; null when closed.
create or replace function public.opening_window(p_court uuid, p_ts timestamptz)
returns int4range
language plpgsql stable set search_path = ''
as $$
declare
  h jsonb;
  o text;
  c text;
begin
  select opening_hours -> (array['mon','tue','wed','thu','fri','sat','sun'])[public.local_isodow(p_ts)]
    into h from public.courts where id = p_court;
  if h is null or jsonb_typeof(h) <> 'object' then return null; end if;
  o := h ->> 'open'; c := h ->> 'close';
  if o is null or c is null then return null; end if;
  return int4range(split_part(o, ':', 1)::int * 60 + split_part(o, ':', 2)::int,
                   split_part(c, ':', 1)::int * 60 + split_part(c, ':', 2)::int);
end;
$$;

-- Frees expired holds (the "check on read/write" half of the 10-minute hold; reads also ignore them).
create or replace function public.release_expired_holds(p_unit uuid default null)
returns integer
language plpgsql security definer set search_path = ''
as $$
declare n integer;
begin
  update public.court_bookings
     set status = 'cancelled', cancel_reason = 'hold_expired', cancelled_at = now()
   where status = 'held' and hold_expires_at <= now() and (p_unit is null or court_unit_id = p_unit);
  get diagnostics n = row_count;
  return n;
end;
$$;
revoke all on function public.release_expired_holds(uuid) from public, anon, authenticated;

create or replace function public.booking_notify(p_booking uuid, p_to uuid, p_event text, p_actor uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare b record;
begin
  select bk.starts_at, bk.ends_at, bk.court_id, u.name as unit_name, c.name as court_name
    into b from public.court_bookings bk
    join public.court_units u on u.id = bk.court_unit_id
    join public.courts c on c.id = bk.court_id
   where bk.id = p_booking;
  if p_to is null or not found then return; end if;
  perform public.create_notification(p_to, 'booking', p_actor, jsonb_build_object(
    'event', p_event, 'booking_id', p_booking, 'court_id', b.court_id, 'title', b.court_name,
    'unit', b.unit_name, 'starts_at', b.starts_at, 'ends_at', b.ends_at));
end;
$$;
revoke all on function public.booking_notify(uuid, uuid, text, uuid) from public, anon, authenticated;

-- ===== player RPCs =====
-- Availability grid for one local day: one row per unit and slot. State: free | taken | blocked | mine | past | unavailable.
create or replace function public.court_availability(p_court uuid, p_day date)
returns table (unit_id uuid, unit_name text, slot_start timestamptz, slot_end timestamptz, price_vnd integer, state text)
language plpgsql stable security definer set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  ct record;
  win int4range;
  day_start timestamptz := p_day::timestamp at time zone 'Asia/Ho_Chi_Minh';
begin
  select c.id, c.slot_minutes, c.booking_enabled into ct from public.courts c where c.id = p_court and c.status = 'published';
  if ct.id is null or not ct.booking_enabled then return; end if;
  win := public.opening_window(p_court, day_start);
  if win is null then return; end if;
  return query
  select u.id, u.name, s.st, s.st + make_interval(mins => ct.slot_minutes), s.price,
    case
      when s.st <= now() then 'past'
      when s.price is null then 'unavailable'
      when exists (select 1 from public.court_bookings b where b.court_unit_id = u.id and b.status = 'blocked'
                     and tstzrange(b.starts_at, b.ends_at) && tstzrange(s.st, s.st + make_interval(mins => ct.slot_minutes))) then 'blocked'
      when exists (select 1 from public.court_bookings b where b.court_unit_id = u.id and b.user_id = me
                     and b.status in ('held', 'confirmed', 'completed', 'no_show')
                     and not (b.status = 'held' and b.hold_expires_at <= now())
                     and tstzrange(b.starts_at, b.ends_at) && tstzrange(s.st, s.st + make_interval(mins => ct.slot_minutes))) then 'mine'
      when exists (select 1 from public.court_bookings b where b.court_unit_id = u.id
                     and b.status in ('held', 'confirmed', 'completed', 'no_show')
                     and not (b.status = 'held' and b.hold_expires_at <= now())
                     and tstzrange(b.starts_at, b.ends_at) && tstzrange(s.st, s.st + make_interval(mins => ct.slot_minutes))) then 'taken'
      else 'free'
    end
  from public.court_units u
  cross join lateral (
    select day_start + make_interval(mins => m) as st, public.slot_price(p_court, day_start + make_interval(mins => m)) as price
    from generate_series(lower(win), upper(win) - ct.slot_minutes, ct.slot_minutes) m
  ) s
  where u.court_id = p_court and u.active
  order by u.name, u.id, s.st;
end;
$$;
revoke all on function public.court_availability(uuid, date) from public;
grant execute on function public.court_availability(uuid, date) to anon, authenticated;

-- Holds a contiguous run of slots on one unit for 10 minutes. The exclusion constraint is the arbiter: of two
-- concurrent calls for the same slot exactly one inserts, the other fails with slot_taken.
create or replace function public.book_court(p_unit uuid, p_start timestamptz, p_end timestamptz)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.assert_active_user();
  u record;
  win int4range;
  slots integer;
  total integer := 0;
  p integer;
  i integer;
  new_id uuid;
begin
  select cu.id, cu.court_id, cu.active, c.slot_minutes, c.booking_enabled, c.status as court_status
    into u from public.court_units cu join public.courts c on c.id = cu.court_id where cu.id = p_unit;
  if u.id is null or u.court_status <> 'published' then perform public.booking_err('not_found'); end if;
  if not u.booking_enabled then perform public.booking_err('booking_disabled'); end if;
  if not u.active then perform public.booking_err('unit_inactive'); end if;
  if p_start is null or p_end is null or p_end <= p_start then perform public.booking_err('invalid_input'); end if;
  if p_start <= now() then perform public.booking_err('in_past'); end if;

  win := public.opening_window(u.court_id, p_start);
  if win is null
     or (p_start at time zone 'Asia/Ho_Chi_Minh')::date <> ((p_end - interval '1 second') at time zone 'Asia/Ho_Chi_Minh')::date
     or public.local_minutes(p_start) < lower(win)
     or public.local_minutes(p_start) + extract(epoch from (p_end - p_start))::integer / 60 > upper(win)
     or (public.local_minutes(p_start) - lower(win)) % u.slot_minutes <> 0
     or (extract(epoch from (p_end - p_start))::integer / 60) % u.slot_minutes <> 0 then
    perform public.booking_err('not_open');
  end if;
  slots := (extract(epoch from (p_end - p_start))::integer / 60) / u.slot_minutes;
  if slots > 4 then perform public.booking_err('too_long'); end if;

  for i in 0 .. slots - 1 loop
    p := public.slot_price(u.court_id, p_start + make_interval(mins => i * u.slot_minutes));
    if p is null then perform public.booking_err('no_price'); end if;
    total := total + p;
  end loop;

  perform public.release_expired_holds(p_unit);
  if (select count(*) from public.court_bookings where user_id = me and status = 'held') >= 3 then
    perform public.booking_err('too_many_holds');
  end if;

  begin
    insert into public.court_bookings (court_id, court_unit_id, user_id, starts_at, ends_at, status, price_vnd, hold_expires_at)
    values (u.court_id, p_unit, me, p_start, p_end, 'held', total, now() + interval '10 minutes')
    returning id into new_id;
  exception when exclusion_violation then
    perform public.booking_err('slot_taken');
  end;
  return new_id;
end;
$$;
revoke all on function public.book_court(uuid, timestamptz, timestamptz) from public, anon;
grant execute on function public.book_court(uuid, timestamptz, timestamptz) to authenticated;

-- held -> confirmed with a payment method ('cash' = pay at court, 'vietqr' = mock transfer).
create or replace function public.confirm_booking(p_booking uuid, p_method text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.assert_active_user();
  b public.court_bookings;
  owner_uid uuid;
begin
  if p_method not in ('cash', 'vietqr') then perform public.booking_err('invalid_input'); end if;
  select * into b from public.court_bookings where id = p_booking and user_id = me for update;
  if b.id is null then perform public.booking_err('not_found'); end if;
  if b.status <> 'held' then perform public.booking_err('invalid_state'); end if;
  if b.hold_expires_at <= now() then perform public.booking_err('hold_expired'); end if;
  if p_method = 'vietqr' and not exists (select 1 from public.court_payment_accounts where court_id = b.court_id) then
    perform public.booking_err('invalid_input');
  end if;
  update public.court_bookings set status = 'confirmed', payment_method = p_method, hold_expires_at = null where id = b.id;
  select owner_id into owner_uid from public.courts where id = b.court_id;
  perform public.booking_notify(b.id, me, 'booking_confirmed', null);
  perform public.booking_notify(b.id, owner_uid, 'booking_received', me);
end;
$$;
revoke all on function public.confirm_booking(uuid, text) from public, anon;
grant execute on function public.confirm_booking(uuid, text) to authenticated;

-- "I have transferred" (mock VietQR): the owner is notified and confirms receipt in /owner.
create or replace function public.mark_transferred(p_booking uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.assert_active_user();
  b public.court_bookings;
  owner_uid uuid;
begin
  select * into b from public.court_bookings where id = p_booking and user_id = me for update;
  if b.id is null then perform public.booking_err('not_found'); end if;
  if b.status <> 'confirmed' or b.payment_method <> 'vietqr' or b.payment_status <> 'unpaid' then
    perform public.booking_err('invalid_state');
  end if;
  update public.court_bookings set payment_status = 'transferred' where id = b.id;
  select owner_id into owner_uid from public.courts where id = b.court_id;
  perform public.booking_notify(b.id, owner_uid, 'booking_transferred', me);
end;
$$;
revoke all on function public.mark_transferred(uuid) from public, anon;
grant execute on function public.mark_transferred(uuid) to authenticated;

-- Account string for the QR of a booking the caller owns (bank details stay private to owner and paying player).
create or replace function public.booking_payment_info(p_booking uuid)
returns table (bank_bin text, account_no text, account_name text, amount_vnd integer, memo text)
language sql stable security definer set search_path = ''
as $$
  select a.bank_bin, a.account_no, a.account_name, b.price_vnd, 'BSN ' || upper(left(b.id::text, 8))
  from public.court_bookings b
  join public.court_payment_accounts a on a.court_id = b.court_id
  where b.id = p_booking and b.user_id = (select auth.uid()) and b.status = 'confirmed' and b.payment_method = 'vietqr';
$$;
revoke all on function public.booking_payment_info(uuid) from public, anon;
grant execute on function public.booking_payment_info(uuid) to authenticated;

-- Player cancel: a hold can always be released; a confirmed booking only before the venue's cutoff.
create or replace function public.cancel_booking(p_booking uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.assert_active_user();
  b public.court_bookings;
  cutoff integer;
  owner_uid uuid;
begin
  select * into b from public.court_bookings where id = p_booking and user_id = me for update;
  if b.id is null then perform public.booking_err('not_found'); end if;
  if b.status not in ('held', 'confirmed') then perform public.booking_err('invalid_state'); end if;
  select cancel_cutoff_hours, owner_id into cutoff, owner_uid from public.courts where id = b.court_id;
  if b.status = 'confirmed' and b.starts_at - make_interval(hours => cutoff) < now() then
    perform public.booking_err('cancel_after_cutoff');
  end if;
  update public.court_bookings
     set status = 'cancelled', cancel_reason = 'player', cancelled_by = me, cancelled_at = now()
   where id = b.id;
  if b.status = 'confirmed' then
    perform public.booking_notify(b.id, me, 'booking_cancelled', null);
    perform public.booking_notify(b.id, owner_uid, 'booking_cancelled_by_player', me);
  end if;
end;
$$;
revoke all on function public.cancel_booking(uuid) from public, anon;
grant execute on function public.cancel_booking(uuid) to authenticated;

-- The caller's bookings (RLS applies: security invoker). Expired holds read as cancelled.
create or replace function public.my_bookings()
returns table (
  id uuid, court_id uuid, court_name text, unit_name text, starts_at timestamptz, ends_at timestamptz, status text,
  payment_method text, payment_status text, price_vnd integer, hold_expires_at timestamptz, cancel_reason text,
  cancel_cutoff_hours integer
)
language sql stable security invoker set search_path = ''
as $$
  select b.id, b.court_id, c.name, u.name, b.starts_at, b.ends_at,
    case when b.status = 'held' and b.hold_expires_at <= now() then 'cancelled' else b.status end,
    b.payment_method, b.payment_status, b.price_vnd, b.hold_expires_at,
    case when b.status = 'held' and b.hold_expires_at <= now() then 'hold_expired' else b.cancel_reason end,
    c.cancel_cutoff_hours
  from public.court_bookings b
  join public.court_units u on u.id = b.court_unit_id
  join public.courts c on c.id = b.court_id
  where b.user_id = (select auth.uid())
  order by b.starts_at desc;
$$;
revoke all on function public.my_bookings() from public, anon;
grant execute on function public.my_bookings() to authenticated;

-- ===== owner RPCs =====
create or replace function public.assert_court_owner(p_court uuid) returns uuid
language plpgsql stable security definer set search_path = ''
as $$
declare me uuid := public.assert_active_user();
begin
  if not exists (select 1 from public.courts where id = p_court and owner_id = me) then
    perform public.booking_err('not_allowed');
  end if;
  return me;
end;
$$;
revoke all on function public.assert_court_owner(uuid) from public, anon;
grant execute on function public.assert_court_owner(uuid) to authenticated;

create or replace function public.owner_update_venue(
  p_court uuid, p_booking_enabled boolean, p_slot_minutes integer, p_cutoff_hours integer, p_opening_hours jsonb
) returns void
language plpgsql security definer set search_path = ''
as $$
declare d text;
begin
  perform public.assert_court_owner(p_court);
  if p_slot_minutes not in (30, 60, 90, 120) or p_cutoff_hours not between 0 and 72
     or p_opening_hours is null or jsonb_typeof(p_opening_hours) <> 'object' then
    perform public.booking_err('invalid_input');
  end if;
  for d in select jsonb_object_keys(p_opening_hours) loop
    if d not in ('mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun')
       or coalesce(p_opening_hours -> d ->> 'open', '') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
       or coalesce(p_opening_hours -> d ->> 'close', '') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
       or (p_opening_hours -> d ->> 'open') >= (p_opening_hours -> d ->> 'close') then
      perform public.booking_err('invalid_input');
    end if;
  end loop;
  update public.courts set booking_enabled = p_booking_enabled, slot_minutes = p_slot_minutes,
    cancel_cutoff_hours = p_cutoff_hours, opening_hours = p_opening_hours where id = p_court;
end;
$$;
revoke all on function public.owner_update_venue(uuid, boolean, integer, integer, jsonb) from public, anon;
grant execute on function public.owner_update_venue(uuid, boolean, integer, integer, jsonb) to authenticated;

create or replace function public.owner_save_unit(p_court uuid, p_unit uuid, p_name text, p_active boolean)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare new_id uuid;
begin
  perform public.assert_court_owner(p_court);
  if char_length(btrim(coalesce(p_name, ''))) not between 1 and 60 then perform public.booking_err('invalid_input'); end if;
  if p_unit is null then
    if (select count(*) from public.court_units where court_id = p_court) >= 20 then perform public.booking_err('invalid_input'); end if;
    insert into public.court_units (court_id, name, active) values (p_court, btrim(p_name), coalesce(p_active, true))
      returning id into new_id;
    return new_id;
  end if;
  update public.court_units set name = btrim(p_name), active = coalesce(p_active, true)
   where id = p_unit and court_id = p_court;
  if not found then perform public.booking_err('not_found'); end if;
  return p_unit;
end;
$$;
revoke all on function public.owner_save_unit(uuid, uuid, text, boolean) from public, anon;
grant execute on function public.owner_save_unit(uuid, uuid, text, boolean) to authenticated;

-- Replaces all price bands: [{ "days": [1..7], "start": "HH:MM", "end": "HH:MM" (or "24:00"), "price": vnd_per_hour }].
create or replace function public.owner_set_price_rules(p_court uuid, p_rules jsonb)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  r jsonb;
  d integer;
  s integer;
  e integer;
begin
  perform public.assert_court_owner(p_court);
  if p_rules is null or jsonb_typeof(p_rules) <> 'array' then perform public.booking_err('invalid_input'); end if;
  delete from public.court_price_rules where court_id = p_court;
  begin
    for r in select * from jsonb_array_elements(p_rules) loop
      if (r ->> 'start') !~ '^[0-2][0-9]:[0-5][0-9]$' or (r ->> 'end') !~ '^[0-2][0-9]:[0-5][0-9]$'
         or jsonb_typeof(r -> 'days') <> 'array' or (r ->> 'price') !~ '^[0-9]{1,9}$' then
        perform public.booking_err('invalid_input');
      end if;
      s := split_part(r ->> 'start', ':', 1)::int * 60 + split_part(r ->> 'start', ':', 2)::int;
      e := split_part(r ->> 'end', ':', 1)::int * 60 + split_part(r ->> 'end', ':', 2)::int;
      if s >= e or e > 1440 then perform public.booking_err('invalid_input'); end if;
      for d in select jsonb_array_elements_text(r -> 'days')::int loop
        insert into public.court_price_rules (court_id, dow, start_min, end_min, price_vnd)
        values (p_court, d, s, e, (r ->> 'price')::int);
      end loop;
    end loop;
  exception
    when exclusion_violation then perform public.booking_err('rules_overlap');
    when check_violation then perform public.booking_err('invalid_input');
  end;
end;
$$;
revoke all on function public.owner_set_price_rules(uuid, jsonb) from public, anon;
grant execute on function public.owner_set_price_rules(uuid, jsonb) to authenticated;

create or replace function public.owner_set_payment_account(p_court uuid, p_bank_bin text, p_account_no text, p_account_name text)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform public.assert_court_owner(p_court);
  begin
    insert into public.court_payment_accounts (court_id, bank_bin, account_no, account_name)
    values (p_court, p_bank_bin, p_account_no, btrim(p_account_name))
    on conflict (court_id) do update
      set bank_bin = excluded.bank_bin, account_no = excluded.account_no, account_name = excluded.account_name;
  exception when check_violation then perform public.booking_err('invalid_input');
  end;
end;
$$;
revoke all on function public.owner_set_payment_account(uuid, text, text, text) from public, anon;
grant execute on function public.owner_set_payment_account(uuid, text, text, text) to authenticated;

-- Bookings and blocks of a venue between two instants (RLS applies: security invoker; owner-only rows).
create or replace function public.owner_bookings(p_court uuid, p_from timestamptz, p_to timestamptz)
returns table (
  id uuid, court_unit_id uuid, unit_name text, user_id uuid, display_name text, starts_at timestamptz, ends_at timestamptz,
  status text, payment_method text, payment_status text, price_vnd integer, note text
)
language sql stable security invoker set search_path = ''
as $$
  select b.id, b.court_unit_id, u.name, b.user_id, p.display_name, b.starts_at, b.ends_at, b.status,
    b.payment_method, b.payment_status, b.price_vnd, b.note
  from public.court_bookings b
  join public.court_units u on u.id = b.court_unit_id
  left join public.profiles p on p.id = b.user_id
  where b.court_id = p_court and b.starts_at < p_to and b.ends_at > p_from
    and not (b.status = 'held' and b.hold_expires_at <= now())
    and b.status <> 'cancelled'
  order by b.starts_at, u.name;
$$;
revoke all on function public.owner_bookings(uuid, timestamptz, timestamptz) from public, anon;
grant execute on function public.owner_bookings(uuid, timestamptz, timestamptz) to authenticated;

create or replace function public.owner_confirm_payment(p_booking uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare b public.court_bookings;
begin
  select * into b from public.court_bookings where id = p_booking for update;
  if b.id is null then perform public.booking_err('not_found'); end if;
  perform public.assert_court_owner(b.court_id);
  if b.status <> 'confirmed' or b.payment_status = 'paid' then perform public.booking_err('invalid_state'); end if;
  update public.court_bookings set payment_status = 'paid' where id = b.id;
  perform public.booking_notify(b.id, b.user_id, 'booking_paid', (select auth.uid()));
end;
$$;
revoke all on function public.owner_confirm_payment(uuid) from public, anon;
grant execute on function public.owner_confirm_payment(uuid) to authenticated;

-- Owner cancel (no cutoff): works on confirmed bookings and on blocks.
create or replace function public.owner_cancel_booking(p_booking uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid;
  b public.court_bookings;
begin
  select * into b from public.court_bookings where id = p_booking for update;
  if b.id is null then perform public.booking_err('not_found'); end if;
  me := public.assert_court_owner(b.court_id);
  if b.status not in ('held', 'confirmed', 'blocked') then perform public.booking_err('invalid_state'); end if;
  update public.court_bookings
     set status = 'cancelled', cancel_reason = 'owner', cancelled_by = me, cancelled_at = now()
   where id = b.id;
  if b.status <> 'blocked' then
    perform public.booking_notify(b.id, b.user_id, 'booking_cancelled_by_owner', me);
  end if;
end;
$$;
revoke all on function public.owner_cancel_booking(uuid) from public, anon;
grant execute on function public.owner_cancel_booking(uuid) to authenticated;

-- After the slot has started: completed or no_show.
create or replace function public.owner_mark_booking(p_booking uuid, p_status text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare b public.court_bookings;
begin
  if p_status not in ('completed', 'no_show') then perform public.booking_err('invalid_input'); end if;
  select * into b from public.court_bookings where id = p_booking for update;
  if b.id is null then perform public.booking_err('not_found'); end if;
  perform public.assert_court_owner(b.court_id);
  if b.status not in ('confirmed', 'completed', 'no_show') or b.starts_at > now() then
    perform public.booking_err('invalid_state');
  end if;
  update public.court_bookings set status = p_status where id = b.id;
end;
$$;
revoke all on function public.owner_mark_booking(uuid, text) from public, anon;
grant execute on function public.owner_mark_booking(uuid, text) to authenticated;

-- Maintenance block. Fails with slot_taken when a live booking overlaps (cancel it first).
create or replace function public.owner_block_slot(p_unit uuid, p_start timestamptz, p_end timestamptz, p_note text default null)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  cid uuid;
  new_id uuid;
begin
  select court_id into cid from public.court_units where id = p_unit;
  if cid is null then perform public.booking_err('not_found'); end if;
  perform public.assert_court_owner(cid);
  if p_start is null or p_end is null or p_end <= p_start or p_end - p_start > interval '7 days' then
    perform public.booking_err('invalid_input');
  end if;
  perform public.release_expired_holds(p_unit);
  begin
    insert into public.court_bookings (court_id, court_unit_id, user_id, starts_at, ends_at, status, note)
    values (cid, p_unit, null, p_start, p_end, 'blocked', left(p_note, 200)) returning id into new_id;
  exception when exclusion_violation then
    perform public.booking_err('slot_taken');
  end;
  return new_id;
end;
$$;
revoke all on function public.owner_block_slot(uuid, timestamptz, timestamptz, text) from public, anon;
grant execute on function public.owner_block_slot(uuid, timestamptz, timestamptz, text) to authenticated;
