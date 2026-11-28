-- R1/M4 Find partners (ITA-26): snapped home point, weekly availability, partner search, play invites.
-- Privacy: the exact location is never stored. Clients send lat/lng once to set_home_location(), which
-- snaps it to a 0.01 degree grid (about 1 km) before saving. The column is not readable by any client role,
-- and search results only expose district + a rounded distance (whole km, at least 1).

-- Opt-out switch: false hides the user from partner search entirely.
alter table public.profiles add column discoverable boolean not null default true;

-- The snapped point lives in its own table with no client grants, so profiles stays free of location columns.
create table public.partner_locations (
  user_id    uuid primary key references public.profiles (id) on delete cascade,
  home_point geography(Point, 4326) not null,
  updated_at timestamptz not null default now()
);
create index partner_locations_home_point_idx on public.partner_locations using gist (home_point);
alter table public.partner_locations enable row level security;
revoke all on public.partner_locations from public, anon, authenticated;

grant update (discoverable) on public.profiles to authenticated;

-- Snaps and stores the caller's home point. Roughly Viet Nam bounds only.
create or replace function public.set_home_location(p_lat double precision, p_lng double precision)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  if p_lat is null or p_lng is null or p_lat not between 8 and 24 or p_lng not between 102 and 110 then
    raise exception 'location outside the supported area' using errcode = '22023';
  end if;
  insert into public.partner_locations (user_id, home_point)
  values ((select auth.uid()),
          extensions.st_point(round(p_lng::numeric, 2)::float8, round(p_lat::numeric, 2)::float8)::extensions.geography)
  on conflict (user_id) do update set home_point = excluded.home_point, updated_at = now();
end;
$$;
revoke all on function public.set_home_location(double precision, double precision) from public, anon;
grant execute on function public.set_home_location(double precision, double precision) to authenticated;

-- Fallback for users who do not share GPS: the centroid of published courts in their district (else province).
create or replace function public.set_home_from_district()
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  me record;
  c record;
begin
  select province_code, district_code into me from public.profiles where id = (select auth.uid());
  if not found or me.province_code is null then return false; end if;
  select avg(lat) as lat, avg(lng) as lng into c from public.courts
  where status = 'published' and province_code = me.province_code
    and (district_code = me.district_code or not exists (
      select 1 from public.courts x
      where x.status = 'published' and x.district_code = me.district_code));
  if c.lat is null then return false; end if;
  perform public.set_home_location(c.lat, c.lng);
  return true;
end;
$$;
revoke all on function public.set_home_from_district() from public, anon;
grant execute on function public.set_home_from_district() to authenticated;

create or replace function public.clear_home_location()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.partner_locations where user_id = (select auth.uid());
$$;
revoke all on function public.clear_home_location() from public, anon;
grant execute on function public.clear_home_location() to authenticated;

create or replace function public.has_home_location()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.partner_locations l where l.user_id = (select auth.uid()));
$$;
revoke all on function public.has_home_location() from public, anon;
grant execute on function public.has_home_location() to authenticated;

-- ===== availability slots: weekday (1 = Monday .. 7 = Sunday) + time range =====
create table public.availability_slots (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  weekday    smallint not null check (weekday between 1 and 7),
  start_time time not null,
  end_time   time not null,
  created_at timestamptz not null default now(),
  check (end_time > start_time),
  unique (user_id, weekday, start_time, end_time)
);
create index availability_slots_lookup_idx on public.availability_slots (weekday, start_time, end_time, user_id);
create index availability_slots_user_idx on public.availability_slots (user_id);

create or replace function public.availability_slots_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.availability_slots where user_id = new.user_id) >= 21 then
    raise exception 'too many availability slots (max 21)' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function public.availability_slots_limit() from public, anon, authenticated;
create trigger availability_slots_limit before insert on public.availability_slots
  for each row execute function public.availability_slots_limit();

alter table public.availability_slots enable row level security;
create policy availability_slots_own on public.availability_slots
  for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.availability_slots from anon, authenticated;
grant select, insert, delete on public.availability_slots to authenticated;

-- ===== search =====
-- Returns only matching, visible players (not banned, not blocked either way, discoverable, with a home
-- point) within p_max_km of the caller's home point, nearest first. Availability: either an explicit
-- window (p_weekday + p_from/p_to) or p_match_my_slots (overlaps any of the caller's own slots).
-- Never returns coordinates; distance_km is a whole number >= 1.
create or replace function public.search_partners(
  p_max_km numeric default 10,
  p_min_level smallint default null,
  p_max_level smallint default null,
  p_play_style text default null,
  p_weekday smallint default null,
  p_from time default null,
  p_to time default null,
  p_match_my_slots boolean default false,
  p_limit integer default 20,
  p_offset integer default 0
) returns table (
  id uuid,
  display_name text,
  avatar_path text,
  skill_level smallint,
  play_style text,
  province_code text,
  district_code text,
  distance_km integer,
  overlap_slots integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  origin extensions.geography;
begin
  if me is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  select l.home_point into origin from public.partner_locations l
  join public.profiles p on p.id = l.user_id
  where l.user_id = me and p.banned_at is null;
  if origin is null then
    return;
  end if;
  p_max_km := least(greatest(coalesce(p_max_km, 10), 1), 100);
  p_limit := least(greatest(coalesce(p_limit, 20), 1), 50);
  p_offset := greatest(coalesce(p_offset, 0), 0);

  return query
  select
    p.id,
    p.display_name,
    p.avatar_path,
    p.skill_level,
    p.play_style,
    p.province_code,
    case when p.show_district then p.district_code end,
    greatest(1, round(extensions.st_distance(l.home_point, origin) / 1000.0))::int,
    (select count(*)::int from public.availability_slots s
      where s.user_id = p.id
        and (
          (p_weekday is not null and s.weekday = p_weekday
            and s.start_time < coalesce(p_to, time '24:00') and s.end_time > coalesce(p_from, time '00:00'))
          or (p_match_my_slots and exists (
            select 1 from public.availability_slots m
            where m.user_id = me and m.weekday = s.weekday
              and m.start_time < s.end_time and m.end_time > s.start_time))
        ))
  from public.partner_locations l
  join public.profiles p on p.id = l.user_id
  where p.id <> me
    and p.banned_at is null
    and p.discoverable
    and extensions.st_dwithin(l.home_point, origin, p_max_km * 1000)
    and (p_min_level is null or p.skill_level >= p_min_level)
    and (p_max_level is null or p.skill_level <= p_max_level)
    and (p_play_style is null or p.play_style = p_play_style)
    and not exists (
      select 1 from public.user_blocks b
      where (b.blocker_id = me and b.blocked_id = p.id) or (b.blocker_id = p.id and b.blocked_id = me))
    and (
      (p_weekday is null and not p_match_my_slots)
      or exists (
        select 1 from public.availability_slots s
        where s.user_id = p.id
          and (
            (p_weekday is not null and s.weekday = p_weekday
              and s.start_time < coalesce(p_to, time '24:00') and s.end_time > coalesce(p_from, time '00:00'))
            or (p_match_my_slots and exists (
              select 1 from public.availability_slots m
              where m.user_id = me and m.weekday = s.weekday
                and m.start_time < s.end_time and m.end_time > s.start_time))
          ))
    )
  order by extensions.st_distance(l.home_point, origin), p.id
  limit p_limit offset p_offset;
end;
$$;
revoke all on function public.search_partners(numeric, smallint, smallint, text, smallint, time, time, boolean, integer, integer) from public, anon;
grant execute on function public.search_partners(numeric, smallint, smallint, text, smallint, time, time, boolean, integer, integer) to authenticated;

-- ===== play invites =====
create table public.play_invites (
  id           uuid primary key default gen_random_uuid(),
  sender_id    uuid not null references public.profiles (id) on delete cascade,
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  court_id     uuid references public.courts (id) on delete set null,
  proposed_at  timestamptz,
  message      text check (message is null or char_length(message) <= 280),
  status       text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'cancelled')),
  created_at   timestamptz not null default now(),
  responded_at timestamptz,
  check (sender_id <> recipient_id)
);
create index play_invites_sender_created_idx on public.play_invites (sender_id, created_at desc);
create index play_invites_recipient_idx on public.play_invites (recipient_id, created_at desc);
-- One open invite per pair and direction.
create unique index play_invites_one_pending_idx on public.play_invites (sender_id, recipient_id) where status = 'pending';

create or replace function public.play_invites_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
begin
  if tg_op = 'INSERT' then
    if new.status <> 'pending' then
      raise exception 'invites start as pending' using errcode = '23514';
    end if;
    if public.is_blocked_between(new.sender_id, new.recipient_id) or public.is_user_banned(new.recipient_id)
       or not exists (select 1 from public.profiles p where p.id = new.recipient_id and p.discoverable) then
      raise exception 'cannot invite this player' using errcode = '42501';
    end if;
    -- Rate limit: 20 invites per rolling 24 hours.
    if (select count(*) from public.play_invites i
        where i.sender_id = new.sender_id and i.created_at > now() - interval '24 hours') >= 20 then
      raise exception 'invite limit reached (20 per day)' using errcode = 'P0429';
    end if;
    new.responded_at := null;
    return new;
  end if;

  -- UPDATE: only the status may change, and only along pending -> accepted | declined | cancelled.
  if (new.sender_id, new.recipient_id, new.court_id, new.proposed_at, new.message, new.created_at)
     is distinct from (old.sender_id, old.recipient_id, old.court_id, old.proposed_at, old.message, old.created_at) then
    raise exception 'invite fields are immutable' using errcode = '42501';
  end if;
  if new.status = old.status then
    return new;
  end if;
  if old.status <> 'pending' then
    raise exception 'invite already %', old.status using errcode = '23514';
  end if;
  -- me is null for trusted server contexts (service role / migrations).
  if me is not null then
    if new.status in ('accepted', 'declined') and me <> old.recipient_id then
      raise exception 'only the recipient can accept or decline' using errcode = '42501';
    end if;
    if new.status = 'cancelled' and me <> old.sender_id then
      raise exception 'only the sender can cancel' using errcode = '42501';
    end if;
  end if;
  new.responded_at := now();
  return new;
end;
$$;
revoke all on function public.play_invites_guard() from public, anon, authenticated;
create trigger play_invites_guard before insert or update on public.play_invites
  for each row execute function public.play_invites_guard();

create or replace function public.play_invites_notify()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    perform public.create_notification(new.recipient_id, 'invite', new.sender_id,
      jsonb_build_object('invite_id', new.id, 'event', 'received'));
  elsif new.status in ('accepted', 'declined') and old.status = 'pending' then
    perform public.create_notification(new.sender_id, 'invite', new.recipient_id,
      jsonb_build_object('invite_id', new.id, 'event', new.status));
  end if;
  return null;
end;
$$;
revoke all on function public.play_invites_notify() from public, anon, authenticated;
create trigger play_invites_notify after insert or update on public.play_invites
  for each row execute function public.play_invites_notify();

alter table public.play_invites enable row level security;
create policy play_invites_select on public.play_invites
  for select to authenticated using ((select auth.uid()) in (sender_id, recipient_id));
create policy play_invites_insert on public.play_invites
  for insert to authenticated with check ((select auth.uid()) = sender_id);
-- Who may take which transition is decided by play_invites_guard.
create policy play_invites_update on public.play_invites
  for update to authenticated
  using ((select auth.uid()) in (sender_id, recipient_id))
  with check ((select auth.uid()) in (sender_id, recipient_id));
revoke all on public.play_invites from anon, authenticated;
grant select on public.play_invites to authenticated;
grant insert (recipient_id, sender_id, court_id, proposed_at, message) on public.play_invites to authenticated;
grant update (status) on public.play_invites to authenticated;
