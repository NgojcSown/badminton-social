-- R3 (ITA-37): MOCK online payment (sandbox only: no real money, no external payment API is ever called).
-- A held booking is paid on a local sandbox checkout page; the page posts an HMAC-signed event to the `payment-webhook`
-- Edge Function, which calls `apply_payment_event` (service role only). Everything that changes money state lives in
-- security-definer functions; tables are read-only for clients. Errors reuse booking_err codes
-- (invalid_input, invalid_state, hold_expired, not_found, not_allowed).

-- ===== booking: new payment method / status =====
alter table public.court_bookings drop constraint court_bookings_payment_method_check;
alter table public.court_bookings add constraint court_bookings_payment_method_check
  check (payment_method in ('cash', 'vietqr', 'online'));
alter table public.court_bookings drop constraint court_bookings_payment_status_check;
alter table public.court_bookings add constraint court_bookings_payment_status_check
  check (payment_status in ('unpaid', 'transferred', 'paid', 'partial'));

-- ===== tables =====
create table public.payments (
  id                uuid primary key,
  booking_id        uuid not null references public.court_bookings (id) on delete cascade,
  court_id          uuid not null references public.courts (id) on delete cascade,
  user_id           uuid not null references public.profiles (id) on delete cascade,
  amount_vnd        integer not null check (amount_vnd > 0),
  type              text not null check (type in ('deposit', 'full')),
  status            text not null default 'pending' check (status in ('pending', 'succeeded', 'failed', 'cancelled', 'refunded')),
  provider          text not null default 'mock' check (provider in ('mock')),
  provider_ref      text not null unique,
  idempotency_key   text not null check (char_length(idempotency_key) between 8 and 80),
  refund_amount_vnd integer not null default 0,
  refund_reason     text,
  succeeded_at      timestamptz,
  refunded_at       timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  check (refund_amount_vnd between 0 and amount_vnd),
  check ((status = 'refunded') = (refund_amount_vnd > 0)),
  unique (user_id, idempotency_key)
);
-- At most one live (pending or paid) payment per booking.
create unique index payments_one_live_per_booking on public.payments (booking_id) where status in ('pending', 'succeeded');
create index payments_court_created_idx on public.payments (court_id, created_at desc);
create index payments_user_idx on public.payments (user_id, created_at desc);

-- Audit trail: every webhook delivery that reached the database and every internal state change.
-- `event_id` is unique: a replayed webhook finds its row and changes nothing.
create table public.payment_events (
  id         bigint generated always as identity primary key,
  payment_id uuid not null references public.payments (id) on delete cascade,
  event_id   text not null unique,
  type       text not null check (type in ('created', 'succeeded', 'failed', 'cancelled', 'refunded', 'superseded', 'released')),
  outcome    text not null default 'applied' check (outcome in ('applied', 'ignored')),
  payload    jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index payment_events_payment_idx on public.payment_events (payment_id, id);

alter table public.payments enable row level security;
alter table public.payment_events enable row level security;
create policy payments_select on public.payments for select to authenticated
  using (user_id = (select auth.uid()) or (select public.owns_court(court_id)) or (select public.is_admin()));
create policy payment_events_select on public.payment_events for select to authenticated
  using (exists (select 1 from public.payments p where p.id = payment_id));
revoke all on public.payments, public.payment_events from anon, authenticated;
grant select on public.payments, public.payment_events to authenticated;

-- ===== internal helpers =====
create or replace function public.payment_log(p_payment uuid, p_type text, p_payload jsonb, p_event_id text default null, p_outcome text default 'applied')
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare n integer;
begin
  insert into public.payment_events (payment_id, event_id, type, outcome, payload)
  values (p_payment, coalesce(p_event_id, 'int_' || gen_random_uuid()::text), p_type, p_outcome, coalesce(p_payload, '{}'::jsonb))
  on conflict (event_id) do nothing;
  get diagnostics n = row_count;
  return n = 1;
end;
$$;
revoke all on function public.payment_log(uuid, text, jsonb, text, text) from public, anon, authenticated;

-- Mock refund: instant and always successful. A real provider adapter would call its API first and record its reference.
create or replace function public.refund_payment_internal(p_payment uuid, p_amount integer, p_reason text, p_actor uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare pay public.payments;
begin
  select * into pay from public.payments where id = p_payment for update;
  if pay.id is null then perform public.booking_err('not_found'); end if;
  if pay.status <> 'succeeded' then perform public.booking_err('invalid_state'); end if;
  if p_amount is null or p_amount < 1 or p_amount > pay.amount_vnd then perform public.booking_err('invalid_input'); end if;
  update public.payments
     set status = 'refunded', refund_amount_vnd = p_amount, refund_reason = p_reason, refunded_at = now(), updated_at = now()
   where id = pay.id;
  update public.court_bookings set payment_status = 'unpaid' where id = pay.booking_id and payment_method = 'online';
  perform public.payment_log(pay.id, 'refunded', jsonb_build_object(
    'amount_vnd', p_amount, 'reason', p_reason, 'actor', p_actor, 'mock_refund_ref', 'mockrf_' || pay.id::text));
  perform public.booking_notify(pay.booking_id, pay.user_id, 'booking_refunded', null);
end;
$$;
revoke all on function public.refund_payment_internal(uuid, integer, text, uuid) from public, anon, authenticated;

-- Cancelling a booking: the live pending payment is cancelled, a paid one is refunded in full (what was paid:
-- the deposit or the whole price). Cancel rules (cutoff) are enforced by the callers.
create or replace function public.settle_payment_on_cancel(p_booking uuid, p_reason text, p_actor uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare pay public.payments;
begin
  for pay in select * from public.payments where booking_id = p_booking and status in ('pending', 'succeeded') for update loop
    if pay.status = 'pending' then
      update public.payments set status = 'cancelled', updated_at = now() where id = pay.id;
      perform public.payment_log(pay.id, 'released', jsonb_build_object('reason', p_reason));
    else
      perform public.refund_payment_internal(pay.id, pay.amount_vnd, p_reason, p_actor);
    end if;
  end loop;
end;
$$;
revoke all on function public.settle_payment_on_cancel(uuid, text, uuid) from public, anon, authenticated;

-- ===== player RPCs =====
-- Creates (or returns, for the same idempotency key) the pending payment of a held booking. The amount is computed here:
-- 'full' = booking price, 'deposit' = 30%. The hold is extended to 10 minutes from now so checkout does not race the timer.
create or replace function public.start_online_payment(p_payment_id uuid, p_booking uuid, p_type text, p_idempotency_key text)
returns public.payments
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.assert_active_user();
  b public.court_bookings;
  pay public.payments;
  amt integer;
begin
  if p_payment_id is null or p_type not in ('deposit', 'full')
     or char_length(coalesce(p_idempotency_key, '')) not between 8 and 80 then
    perform public.booking_err('invalid_input');
  end if;
  select * into pay from public.payments where user_id = me and idempotency_key = p_idempotency_key;
  if pay.id is not null then
    if pay.booking_id <> p_booking or pay.type <> p_type then perform public.booking_err('invalid_input'); end if;
    return pay;
  end if;

  select * into b from public.court_bookings where id = p_booking and user_id = me for update;
  if b.id is null then perform public.booking_err('not_found'); end if;
  if b.status <> 'held' then perform public.booking_err('invalid_state'); end if;
  if b.hold_expires_at <= now() then perform public.booking_err('hold_expired'); end if;
  amt := case p_type when 'full' then b.price_vnd else round(b.price_vnd * 0.3)::integer end;
  if amt < 1 then perform public.booking_err('invalid_input'); end if;

  -- Switching deposit <-> full replaces the earlier pending payment.
  for pay in select * from public.payments where booking_id = b.id and status = 'pending' for update loop
    update public.payments set status = 'cancelled', updated_at = now() where id = pay.id;
    perform public.payment_log(pay.id, 'superseded', '{}'::jsonb);
  end loop;

  begin
    insert into public.payments (id, booking_id, court_id, user_id, amount_vnd, type, provider_ref, idempotency_key)
    values (p_payment_id, b.id, b.court_id, me, amt, p_type, 'mock_' || p_payment_id::text, p_idempotency_key)
    returning * into pay;
  exception when unique_violation then
    perform public.booking_err('invalid_input');
  end;
  update public.court_bookings set hold_expires_at = greatest(hold_expires_at, now() + interval '10 minutes') where id = b.id;
  perform public.payment_log(pay.id, 'created', jsonb_build_object('amount_vnd', amt, 'type', p_type));
  return pay;
end;
$$;
revoke all on function public.start_online_payment(uuid, uuid, text, text) from public, anon;
grant execute on function public.start_online_payment(uuid, uuid, text, text) to authenticated;

-- What the sandbox checkout page shows. The unguessable payment id is the capability (the page also opens from the
-- mobile in-app browser, which has no web session), so only non-sensitive summary fields are returned.
create or replace function public.get_checkout(p_payment uuid)
returns table (
  payment_id uuid, status text, type text, amount_vnd integer, refund_amount_vnd integer, booking_id uuid,
  booking_status text, booking_total_vnd integer, court_name text, unit_name text, starts_at timestamptz,
  ends_at timestamptz, provider_ref text
)
language sql stable security definer set search_path = ''
as $$
  select p.id, p.status, p.type, p.amount_vnd, p.refund_amount_vnd, b.id, b.status, b.price_vnd, c.name, u.name,
         b.starts_at, b.ends_at, p.provider_ref
  from public.payments p
  join public.court_bookings b on b.id = p.booking_id
  join public.courts c on c.id = p.court_id
  join public.court_units u on u.id = b.court_unit_id
  where p.id = p_payment;
$$;
revoke all on function public.get_checkout(uuid) from public;
grant execute on function public.get_checkout(uuid) to anon, authenticated;

-- ===== webhook (service role only) =====
-- Returns 'applied' | 'duplicate' | 'ignored' | 'unknown_payment'. Idempotent twice over: the event id is unique, and
-- only a pending payment can move (a second, different event for a settled payment is 'ignored').
create or replace function public.apply_payment_event(p_provider_ref text, p_event_id text, p_event text, p_payload jsonb default '{}'::jsonb)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  pay public.payments;
  b public.court_bookings;
  owner_uid uuid;
  confirmed boolean := false;
begin
  if p_event not in ('succeeded', 'failed', 'cancelled') or char_length(coalesce(p_event_id, '')) not between 8 and 120 then
    perform public.booking_err('invalid_input');
  end if;
  select * into pay from public.payments where provider_ref = p_provider_ref for update;
  if pay.id is null then return 'unknown_payment'; end if;
  if exists (select 1 from public.payment_events where event_id = p_event_id) then return 'duplicate'; end if;
  if pay.status <> 'pending' then
    perform public.payment_log(pay.id, p_event, p_payload, p_event_id, 'ignored');
    return 'ignored';
  end if;

  select * into b from public.court_bookings where id = pay.booking_id for update;

  if p_event = 'succeeded' then
    -- Confirm the booking if it is still held, or its expired hold is still free (the exclusion constraint decides).
    begin
      if b.status = 'held' or (b.status = 'cancelled' and b.cancel_reason = 'hold_expired') then
        update public.court_bookings
           set status = 'confirmed', payment_method = 'online', hold_expires_at = null, cancel_reason = null, cancelled_at = null,
               payment_status = case when pay.type = 'full' then 'paid' else 'partial' end
         where id = b.id;
        confirmed := true;
      end if;
    exception when exclusion_violation then
      confirmed := false;
    end;
    update public.payments set status = 'succeeded', succeeded_at = now(), updated_at = now() where id = pay.id;
    perform public.payment_log(pay.id, 'succeeded', p_payload, p_event_id);
    if confirmed then
      select owner_id into owner_uid from public.courts where id = b.court_id;
      perform public.booking_notify(b.id, pay.user_id, 'booking_confirmed', null);
      perform public.booking_notify(b.id, owner_uid, 'booking_received', pay.user_id);
    else
      -- Paid but the slot is gone (hold released and re-booked, or booking cancelled): give the money back.
      perform public.refund_payment_internal(pay.id, pay.amount_vnd, 'slot_unavailable', null);
    end if;
    return 'applied';
  end if;

  update public.payments set status = p_event, updated_at = now() where id = pay.id;
  perform public.payment_log(pay.id, p_event, p_payload, p_event_id);
  if b.status = 'held' then
    update public.court_bookings
       set status = 'cancelled', cancel_reason = 'payment_' || p_event, cancelled_at = now()
     where id = b.id;
  end if;
  return 'applied';
end;
$$;
revoke all on function public.apply_payment_event(text, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.apply_payment_event(text, text, text, jsonb) to service_role;

-- ===== cancel flows: release the pending payment / refund the paid one =====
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
  perform public.settle_payment_on_cancel(b.id, 'booking_cancelled', me);
  if b.status = 'confirmed' then
    perform public.booking_notify(b.id, me, 'booking_cancelled', null);
    perform public.booking_notify(b.id, owner_uid, 'booking_cancelled_by_player', me);
  end if;
end;
$$;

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
    perform public.settle_payment_on_cancel(b.id, 'owner_cancelled', me);
    perform public.booking_notify(b.id, b.user_id, 'booking_cancelled_by_owner', me);
  end if;
end;
$$;

-- Manual refund by the venue owner (or an admin) of a paid payment; p_amount null = everything paid.
create or replace function public.owner_refund_payment(p_payment uuid, p_amount integer default null)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.assert_active_user();
  pay public.payments;
begin
  select * into pay from public.payments where id = p_payment for update;
  if pay.id is null then perform public.booking_err('not_found'); end if;
  if not (public.is_admin() or exists (select 1 from public.courts where id = pay.court_id and owner_id = me)) then
    perform public.booking_err('not_allowed');
  end if;
  perform public.refund_payment_internal(pay.id, coalesce(p_amount, pay.amount_vnd), 'manual', me);
end;
$$;
revoke all on function public.owner_refund_payment(uuid, integer) from public, anon;
grant execute on function public.owner_refund_payment(uuid, integer) to authenticated;

-- ===== reconciliation (owner: own venues; admin: everything) =====
create or replace function public.payment_net(p_status text, p_amount integer, p_refund integer)
returns integer
language sql immutable set search_path = ''
as $$ select case p_status when 'succeeded' then p_amount when 'refunded' then p_amount - p_refund else 0 end; $$;

create or replace function public.reconciliation(p_court uuid, p_from timestamptz, p_to timestamptz)
returns table (
  payment_id uuid, created_at timestamptz, court_id uuid, court_name text, booking_id uuid, unit_name text,
  starts_at timestamptz, player_name text, type text, status text, amount_vnd integer, refund_amount_vnd integer, net_vnd integer
)
language plpgsql stable security definer set search_path = ''
as $$
begin
  -- Security definer (admins have no RLS read on bookings): authorization is explicit here.
  if not (public.is_admin() or exists (select 1 from public.courts where owner_id = (select auth.uid()))) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  return query
  select p.id, p.created_at, p.court_id, c.name, p.booking_id, u.name, b.starts_at, pr.display_name, p.type, p.status,
         p.amount_vnd, p.refund_amount_vnd, public.payment_net(p.status, p.amount_vnd, p.refund_amount_vnd)
  from public.payments p
  join public.courts c on c.id = p.court_id
  join public.court_bookings b on b.id = p.booking_id
  join public.court_units u on u.id = b.court_unit_id
  left join public.profiles pr on pr.id = p.user_id
  where (p_court is null or p.court_id = p_court)
    and (public.is_admin() or c.owner_id = (select auth.uid()))
    and p.created_at >= p_from and p.created_at < p_to
  order by p.created_at desc, p.id;
end;
$$;
revoke all on function public.reconciliation(uuid, timestamptz, timestamptz) from public, anon;
grant execute on function public.reconciliation(uuid, timestamptz, timestamptz) to authenticated;

create or replace function public.reconciliation_summary(p_court uuid, p_from timestamptz, p_to timestamptz)
returns table (court_id uuid, court_name text, status text, payments integer, amount_vnd bigint, refunded_vnd bigint, net_vnd bigint)
language sql stable security invoker set search_path = ''
as $$
  select r.court_id, r.court_name, r.status, count(*)::integer, sum(r.amount_vnd)::bigint, sum(r.refund_amount_vnd)::bigint, sum(r.net_vnd)::bigint
  from public.reconciliation(p_court, p_from, p_to) r
  group by r.court_id, r.court_name, r.status
  order by r.court_name, r.status;
$$;
revoke all on function public.reconciliation_summary(uuid, timestamptz, timestamptz) from public, anon;
grant execute on function public.reconciliation_summary(uuid, timestamptz, timestamptz) to authenticated;
