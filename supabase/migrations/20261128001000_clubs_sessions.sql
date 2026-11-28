-- R1/M4 Clubs, play sessions, match results (ITA-27).
-- Writes go through security-definer RPCs; clients only get SELECT (plus a few column-level updates).
-- Slot safety: every join/leave/promote takes `select ... for update` on the session row, and a trigger on
-- session_participants re-checks capacity under the same lock, so concurrent joins can never overbook.

-- ===== clubs =====
create table public.clubs (
  id            uuid primary key default gen_random_uuid(),
  name          text not null check (char_length(btrim(name)) between 2 and 80),
  description   text check (description is null or char_length(description) <= 1000),
  province_code text not null,
  district_code text not null,
  join_policy   text not null default 'public' check (join_policy in ('public', 'approval')),
  created_by    uuid references public.profiles (id) on delete set null,
  created_at    timestamptz not null default now(),
  foreign key (province_code, district_code) references public.regions (province_code, district_code)
);
create index clubs_district_idx on public.clubs (province_code, district_code);

create table public.club_members (
  club_id   uuid not null references public.clubs (id) on delete cascade,
  user_id   uuid not null references public.profiles (id) on delete cascade,
  role      text not null default 'member' check (role in ('owner', 'admin', 'member')),
  status    text not null default 'active' check (status in ('active', 'pending')),
  joined_at timestamptz not null default now(),
  primary key (club_id, user_id),
  check (status = 'active' or role = 'member')
);
create index club_members_user_idx on public.club_members (user_id);
-- Exactly one owner per club.
create unique index club_members_one_owner_idx on public.club_members (club_id) where role = 'owner';

create or replace function public.is_club_member(p_club uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.club_members m
    where m.club_id = p_club and m.user_id = (select auth.uid()) and m.status = 'active');
$$;
create or replace function public.is_club_admin(p_club uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.club_members m
    where m.club_id = p_club and m.user_id = (select auth.uid()) and m.status = 'active'
      and m.role in ('owner', 'admin'));
$$;
revoke all on function public.is_club_member(uuid), public.is_club_admin(uuid) from public, anon;
grant execute on function public.is_club_member(uuid), public.is_club_admin(uuid) to authenticated;

alter table public.clubs enable row level security;
create policy clubs_select on public.clubs for select to authenticated using (true);
create policy clubs_update_admin on public.clubs for update to authenticated
  using (public.is_club_admin(id)) with check (public.is_club_admin(id));
create policy clubs_delete_owner on public.clubs for delete to authenticated
  using (exists (select 1 from public.club_members m
    where m.club_id = id and m.user_id = (select auth.uid()) and m.role = 'owner'));
revoke all on public.clubs from anon, authenticated;
grant select, delete on public.clubs to authenticated;
grant update (name, description, join_policy, province_code, district_code) on public.clubs to authenticated;

alter table public.club_members enable row level security;
-- Own rows; active members see the roster; admins also see pending requests (via is_club_admin).
create policy club_members_select on public.club_members for select to authenticated
  using (user_id = (select auth.uid())
         or (status = 'active' and public.is_club_member(club_id))
         or public.is_club_admin(club_id));
revoke all on public.club_members from anon, authenticated;
grant select on public.club_members to authenticated;

create or replace function public.assert_active_user()
returns uuid
language plpgsql stable security definer set search_path = ''
as $$
declare me uuid := (select auth.uid());
begin
  if me is null then raise exception 'not authenticated' using errcode = '42501'; end if;
  if public.is_user_banned(me) then raise exception 'account suspended' using errcode = '42501'; end if;
  return me;
end;
$$;
revoke all on function public.assert_active_user() from public, anon;
grant execute on function public.assert_active_user() to authenticated;

create or replace function public.create_club(
  p_name text, p_description text, p_province_code text, p_district_code text, p_join_policy text default 'public'
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.assert_active_user();
  cid uuid;
begin
  if (select count(*) from public.club_members where user_id = me and role = 'owner') >= 5 then
    raise exception 'club limit reached (5 owned clubs)' using errcode = 'P0429';
  end if;
  insert into public.clubs (name, description, province_code, district_code, join_policy, created_by)
  values (btrim(p_name), nullif(btrim(p_description), ''), p_province_code, p_district_code, p_join_policy, me)
  returning id into cid;
  insert into public.club_members (club_id, user_id, role) values (cid, me, 'owner');
  return cid;
end;
$$;

-- Returns 'active' (public club) or 'pending' (approval required). Idempotent.
create or replace function public.join_club(p_club uuid)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.assert_active_user();
  c public.clubs;
  existing public.club_members;
  new_status text;
  admin_id uuid;
begin
  select * into c from public.clubs where id = p_club;
  if not found then raise exception 'club not found' using errcode = 'P0002'; end if;
  select * into existing from public.club_members where club_id = p_club and user_id = me;
  if found then return existing.status; end if;
  new_status := case when c.join_policy = 'public' then 'active' else 'pending' end;
  insert into public.club_members (club_id, user_id, status) values (p_club, me, new_status);
  if new_status = 'pending' then
    for admin_id in select user_id from public.club_members
      where club_id = p_club and role in ('owner', 'admin') and status = 'active' loop
      perform public.create_notification(admin_id, 'invite', me,
        jsonb_build_object('event', 'club_request', 'club_id', p_club, 'title', c.name));
    end loop;
  end if;
  return new_status;
end;
$$;

-- Leave a club or withdraw a pending request. The owner must transfer ownership first.
create or replace function public.leave_club(p_club uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare me uuid := public.assert_active_user();
begin
  if exists (select 1 from public.club_members where club_id = p_club and user_id = me and role = 'owner') then
    raise exception 'the owner must transfer ownership before leaving' using errcode = '23514';
  end if;
  delete from public.club_members where club_id = p_club and user_id = me;
  -- Future club-only sessions are no longer joinable: drop the user from them (promoting waitlists).
  perform public.session_leave_for_club(p_club, me);
end;
$$;

-- Admin approves or rejects a pending request.
create or replace function public.review_club_member(p_club uuid, p_user uuid, p_approve boolean)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.assert_active_user();
  c_name text;
begin
  if not public.is_club_admin(p_club) then raise exception 'club admins only' using errcode = '42501'; end if;
  select name into c_name from public.clubs where id = p_club;
  if p_approve then
    update public.club_members set status = 'active', joined_at = now()
    where club_id = p_club and user_id = p_user and status = 'pending';
  else
    delete from public.club_members where club_id = p_club and user_id = p_user and status = 'pending';
  end if;
  if found then
    perform public.create_notification(p_user, 'invite', me,
      jsonb_build_object('event', case when p_approve then 'club_approved' else 'club_rejected' end,
                         'club_id', p_club, 'title', c_name));
  end if;
end;
$$;

-- Owner promotes/demotes; role 'owner' transfers ownership (the previous owner becomes admin).
create or replace function public.set_club_member_role(p_club uuid, p_user uuid, p_role text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare me uuid := public.assert_active_user();
begin
  if p_role not in ('owner', 'admin', 'member') then raise exception 'invalid role' using errcode = '22023'; end if;
  if not exists (select 1 from public.club_members where club_id = p_club and user_id = me and role = 'owner') then
    raise exception 'only the owner can change roles' using errcode = '42501';
  end if;
  if not exists (select 1 from public.club_members where club_id = p_club and user_id = p_user and status = 'active') then
    raise exception 'not an active member' using errcode = '22023';
  end if;
  if p_user = me then
    if p_role <> 'owner' then raise exception 'transfer ownership instead' using errcode = '23514'; end if;
    return;
  end if;
  if p_role = 'owner' then
    update public.club_members set role = 'admin' where club_id = p_club and user_id = me;
  end if;
  update public.club_members set role = p_role where club_id = p_club and user_id = p_user;
end;
$$;

-- Admins remove a member; admins cannot remove the owner or other admins (only the owner can).
create or replace function public.remove_club_member(p_club uuid, p_user uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.assert_active_user();
  target_role text;
  my_role text;
begin
  select role into my_role from public.club_members where club_id = p_club and user_id = me and status = 'active';
  select role into target_role from public.club_members where club_id = p_club and user_id = p_user;
  if my_role not in ('owner', 'admin') then raise exception 'club admins only' using errcode = '42501'; end if;
  if target_role is null then return; end if;
  if target_role = 'owner' or (target_role = 'admin' and my_role <> 'owner') then
    raise exception 'not allowed to remove this member' using errcode = '42501';
  end if;
  delete from public.club_members where club_id = p_club and user_id = p_user;
  perform public.session_leave_for_club(p_club, p_user);
end;
$$;

-- Club directory with counts and the caller's own membership. Names/descriptions are public.
create or replace function public.list_clubs(
  p_query text default null, p_province text default null, p_district text default null,
  p_mine boolean default false, p_limit integer default 20, p_offset integer default 0
) returns table (
  id uuid, name text, description text, province_code text, district_code text, join_policy text,
  member_count integer, my_role text, my_status text
)
language sql stable security definer set search_path = ''
as $$
  select c.id, c.name, c.description, c.province_code, c.district_code, c.join_policy,
    (select count(*)::int from public.club_members m where m.club_id = c.id and m.status = 'active'),
    me.role, me.status
  from public.clubs c
  left join public.club_members me on me.club_id = c.id and me.user_id = (select auth.uid())
  where (select auth.uid()) is not null
    and (p_query is null or c.name ilike '%' || replace(replace(p_query, '%', ''), '_', '') || '%')
    and (p_province is null or c.province_code = p_province)
    and (p_district is null or c.district_code = p_district)
    and (not coalesce(p_mine, false) or me.user_id is not null)
  order by c.name, c.id
  limit least(greatest(coalesce(p_limit, 20), 1), 50) offset greatest(coalesce(p_offset, 0), 0);
$$;

-- ===== play sessions =====
create table public.play_sessions (
  id                    uuid primary key default gen_random_uuid(),
  club_id               uuid references public.clubs (id) on delete cascade,
  host_id               uuid references public.profiles (id) on delete set null,
  court_id              uuid not null references public.courts (id),
  title                 text check (title is null or char_length(btrim(title)) between 1 and 120),
  notes                 text check (notes is null or char_length(notes) <= 1000),
  starts_at             timestamptz not null,
  ends_at               timestamptz not null,
  max_slots             smallint not null check (max_slots between 2 and 40),
  min_level             smallint check (min_level between 1 and 7),
  max_level             smallint check (max_level between 1 and 7),
  total_cost_vnd        integer not null default 0 check (total_cost_vnd between 0 and 100000000),
  visibility            text not null default 'public' check (visibility in ('public', 'club')),
  -- Leaving a joined spot is blocked this many minutes before the start (waitlisted users can always leave).
  cancel_cutoff_minutes integer not null default 120 check (cancel_cutoff_minutes between 0 and 10080),
  status                text not null default 'open' check (status in ('open', 'cancelled')),
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  check (ends_at > starts_at),
  check (min_level is null or max_level is null or min_level <= max_level),
  check (visibility = 'public' or club_id is not null)
);
create index play_sessions_start_idx on public.play_sessions (starts_at) where status = 'open';
create index play_sessions_club_idx on public.play_sessions (club_id, starts_at);

create table public.session_participants (
  session_id uuid not null references public.play_sessions (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  status     text not null check (status in ('joined', 'waitlist', 'cancelled')),
  -- Waitlist order = created_at; re-joining after cancelling goes to the back of the line.
  created_at timestamptz not null default now(),
  primary key (session_id, user_id)
);
create index session_participants_user_idx on public.session_participants (user_id, status);
create index session_participants_wait_idx on public.session_participants (session_id, created_at) where status = 'waitlist';

-- Cost split: equal shares of the total, rounded UP to the next 1,000 VND so the host never ends short.
-- Deterministic and shown per person. n is clamped to at least 1.
create or replace function public.session_cost_per_person(p_total integer, p_people integer)
returns integer
language sql immutable parallel safe
as $$
  select (ceil(p_total::numeric / greatest(p_people, 1) / 1000) * 1000)::integer;
$$;
grant execute on function public.session_cost_per_person(integer, integer) to authenticated;

create or replace function public.can_view_session(p_session uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.play_sessions s
    where s.id = p_session
      and (s.visibility = 'public' or s.host_id = (select auth.uid()) or public.is_club_member(s.club_id))
      and not (s.host_id is not null and public.is_blocked_between(s.host_id, (select auth.uid())))
  );
$$;
-- Club admins for club sessions; the host for standalone sessions.
create or replace function public.can_manage_session(p_session uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.play_sessions s
    where s.id = p_session
      and case when s.club_id is not null then public.is_club_admin(s.club_id)
               else s.host_id = (select auth.uid()) end
  );
$$;
revoke all on function public.can_view_session(uuid), public.can_manage_session(uuid) from public, anon;
grant execute on function public.can_view_session(uuid), public.can_manage_session(uuid) to authenticated;

alter table public.play_sessions enable row level security;
create policy play_sessions_select on public.play_sessions for select to authenticated
  using (visibility = 'public' or host_id = (select auth.uid()) or public.is_club_member(club_id));
create policy play_sessions_update on public.play_sessions for update to authenticated
  using (public.can_manage_session(id)) with check (public.can_manage_session(id));
revoke all on public.play_sessions from anon, authenticated;
grant select on public.play_sessions to authenticated;
grant update (court_id, title, notes, starts_at, ends_at, max_slots, min_level, max_level, total_cost_vnd,
              cancel_cutoff_minutes) on public.play_sessions to authenticated;

alter table public.session_participants enable row level security;
create policy session_participants_select on public.session_participants for select to authenticated
  using (user_id = (select auth.uid()) or public.can_view_session(session_id));
revoke all on public.session_participants from anon, authenticated;
grant select on public.session_participants to authenticated;

-- Promote waitlisted users (oldest first) while there are free slots. Caller holds the session lock.
create or replace function public.promote_waitlist(p_session uuid)
returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  s public.play_sessions;
  free_slots integer;
  promoted integer := 0;
  uid uuid;
begin
  select * into s from public.play_sessions where id = p_session for update;
  if not found or s.status <> 'open' then return 0; end if;
  select s.max_slots - count(*) into free_slots
  from public.session_participants where session_id = p_session and status = 'joined';
  while free_slots > 0 loop
    select user_id into uid from public.session_participants
    where session_id = p_session and status = 'waitlist'
    order by created_at, user_id limit 1;
    exit when uid is null;
    update public.session_participants set status = 'joined'
    where session_id = p_session and user_id = uid;
    perform public.create_notification(uid, 'session_reminder', null,
      jsonb_build_object('event', 'promoted', 'session_id', p_session, 'title', coalesce(s.title, '')));
    free_slots := free_slots - 1;
    promoted := promoted + 1;
    uid := null;
  end loop;
  return promoted;
end;
$$;
revoke all on function public.promote_waitlist(uuid) from public, anon, authenticated;

-- DB-level capacity guard: whatever writes 'joined', the session row lock serialises it and the count is checked.
create or replace function public.session_participants_capacity()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  cap smallint;
  taken integer;
begin
  if new.status <> 'joined' or (tg_op = 'UPDATE' and old.status = 'joined') then
    return new;
  end if;
  select max_slots into cap from public.play_sessions where id = new.session_id for update;
  select count(*) into taken from public.session_participants
  where session_id = new.session_id and status = 'joined' and user_id <> new.user_id;
  if taken >= cap then
    raise exception 'session is full' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function public.session_participants_capacity() from public, anon, authenticated;
create trigger session_participants_capacity before insert or update on public.session_participants
  for each row execute function public.session_participants_capacity();

create or replace function public.create_session(
  p_court uuid, p_starts_at timestamptz, p_ends_at timestamptz, p_max_slots integer,
  p_club uuid default null, p_title text default null, p_notes text default null,
  p_min_level smallint default null, p_max_level smallint default null,
  p_total_cost_vnd integer default 0, p_visibility text default 'public',
  p_cancel_cutoff_minutes integer default 120
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.assert_active_user();
  sid uuid;
begin
  if p_club is not null and not public.is_club_admin(p_club) then
    raise exception 'only club admins can create club sessions' using errcode = '42501';
  end if;
  if p_club is null and p_visibility <> 'public' then
    raise exception 'members-only sessions need a club' using errcode = '23514';
  end if;
  if p_starts_at <= now() then
    raise exception 'the session must start in the future' using errcode = '23514';
  end if;
  if not exists (select 1 from public.courts where id = p_court and status = 'published') then
    raise exception 'court not found' using errcode = '22023';
  end if;
  if p_club is null and (select count(*) from public.play_sessions
      where host_id = me and club_id is null and starts_at > now() and status = 'open') >= 20 then
    raise exception 'too many open sessions' using errcode = 'P0429';
  end if;
  insert into public.play_sessions (club_id, host_id, court_id, title, notes, starts_at, ends_at, max_slots,
    min_level, max_level, total_cost_vnd, visibility, cancel_cutoff_minutes)
  values (p_club, me, p_court, nullif(btrim(p_title), ''), nullif(btrim(p_notes), ''), p_starts_at, p_ends_at,
    p_max_slots, p_min_level, p_max_level, p_total_cost_vnd, p_visibility, p_cancel_cutoff_minutes)
  returning id into sid;
  -- The host takes the first slot.
  insert into public.session_participants (session_id, user_id, status) values (sid, me, 'joined');
  return sid;
end;
$$;

-- Returns 'joined' or 'waitlist'. Idempotent for someone already in.
create or replace function public.join_session(p_session uuid)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.assert_active_user();
  s public.play_sessions;
  lvl smallint;
  existing text;
  taken integer;
  result text;
begin
  select * into s from public.play_sessions where id = p_session for update;
  if not found or not public.can_view_session(p_session) then
    raise exception 'session not found' using errcode = 'P0002';
  end if;
  if s.status <> 'open' or s.starts_at <= now() then
    raise exception 'session is closed' using errcode = '23514';
  end if;
  if s.visibility = 'club' and not public.is_club_member(s.club_id) then
    raise exception 'members only' using errcode = '42501';
  end if;
  select status into existing from public.session_participants where session_id = p_session and user_id = me;
  if existing in ('joined', 'waitlist') then return existing; end if;

  select skill_level into lvl from public.profiles where id = me;
  if (s.min_level is not null or s.max_level is not null)
     and (lvl is null or lvl < coalesce(s.min_level, 1) or lvl > coalesce(s.max_level, 7)) then
    raise exception 'your level is outside this session''s range' using errcode = '22023';
  end if;

  select count(*) into taken from public.session_participants where session_id = p_session and status = 'joined';
  result := case when taken < s.max_slots then 'joined' else 'waitlist' end;
  insert into public.session_participants (session_id, user_id, status, created_at)
  values (p_session, me, result, now())
  on conflict (session_id, user_id) do update set status = excluded.status, created_at = excluded.created_at;
  return result;
end;
$$;

-- Leave (cancel) a spot. Joined players cannot leave inside the cutoff window; the oldest waitlisted
-- player is promoted automatically.
create or replace function public.leave_session(p_session uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.assert_active_user();
  s public.play_sessions;
  cur text;
begin
  select * into s from public.play_sessions where id = p_session for update;
  if not found then raise exception 'session not found' using errcode = 'P0002'; end if;
  select status into cur from public.session_participants where session_id = p_session and user_id = me;
  if cur is null or cur = 'cancelled' then return; end if;
  if cur = 'joined' and now() > s.starts_at - make_interval(mins => s.cancel_cutoff_minutes) then
    raise exception 'too late to cancel (cutoff passed)' using errcode = '23514';
  end if;
  update public.session_participants set status = 'cancelled' where session_id = p_session and user_id = me;
  if cur = 'joined' then perform public.promote_waitlist(p_session); end if;
end;
$$;

-- Used when someone leaves/is removed from a club: drop them from upcoming club-only sessions.
create or replace function public.session_leave_for_club(p_club uuid, p_user uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare r record;
begin
  for r in
    select p.session_id, p.status
    from public.session_participants p
    join public.play_sessions s on s.id = p.session_id
    where s.club_id = p_club and s.visibility = 'club' and s.starts_at > now()
      and p.user_id = p_user and p.status in ('joined', 'waitlist')
  loop
    perform 1 from public.play_sessions where id = r.session_id for update;
    update public.session_participants set status = 'cancelled' where session_id = r.session_id and user_id = p_user;
    if r.status = 'joined' then perform public.promote_waitlist(r.session_id); end if;
  end loop;
end;
$$;
revoke all on function public.session_leave_for_club(uuid, uuid) from public, anon, authenticated;

-- Admin/host cancels the whole session and tells everyone.
create or replace function public.cancel_session(p_session uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.assert_active_user();
  s public.play_sessions;
  r record;
begin
  select * into s from public.play_sessions where id = p_session for update;
  if not found or not public.can_manage_session(p_session) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if s.status = 'cancelled' then return; end if;
  update public.play_sessions set status = 'cancelled' where id = p_session;
  for r in select user_id from public.session_participants
    where session_id = p_session and status in ('joined', 'waitlist') and user_id <> me loop
    perform public.create_notification(r.user_id, 'session_reminder', me,
      jsonb_build_object('event', 'cancelled', 'session_id', p_session, 'title', coalesce(s.title, '')));
  end loop;
end;
$$;

-- Edit guard: capacity cannot drop below the joined count; more capacity promotes the waitlist; the
-- start must stay in the future for open sessions.
create or replace function public.play_sessions_guard()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  new.updated_at := now();
  if new.max_slots < (select count(*) from public.session_participants where session_id = new.id and status = 'joined') then
    raise exception 'slots cannot go below the number of joined players' using errcode = '23514';
  end if;
  if new.status = 'cancelled' and old.status = 'open' then
    return new;
  end if;
  if new.starts_at is distinct from old.starts_at and new.starts_at <= now() then
    raise exception 'the session must start in the future' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function public.play_sessions_guard() from public, anon, authenticated;
create trigger play_sessions_guard before update on public.play_sessions
  for each row execute function public.play_sessions_guard();

create or replace function public.play_sessions_after_update()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.max_slots > old.max_slots then perform public.promote_waitlist(new.id); end if;
  return null;
end;
$$;
revoke all on function public.play_sessions_after_update() from public, anon, authenticated;
create trigger play_sessions_after_update after update on public.play_sessions
  for each row execute function public.play_sessions_after_update();

-- Session list/detail with live numbers. Visibility is enforced by RLS (security invoker) on play_sessions.
create or replace function public.list_sessions(
  p_club uuid default null, p_from timestamptz default now(), p_mine boolean default false,
  p_limit integer default 20, p_offset integer default 0, p_session uuid default null
) returns table (
  id uuid, club_id uuid, club_name text, host_id uuid, host_name text, court_id uuid, court_name text,
  title text, notes text, starts_at timestamptz, ends_at timestamptz, max_slots integer,
  min_level integer, max_level integer, total_cost_vnd integer, visibility text, status text,
  cancel_cutoff_minutes integer, joined_count integer, waitlist_count integer,
  cost_per_person_vnd integer, cost_if_full_vnd integer, my_status text, can_manage boolean
)
language sql stable security invoker set search_path = ''
as $$
  select s.id, s.club_id, c.name, s.host_id, h.display_name, s.court_id, ct.name,
    s.title, s.notes, s.starts_at, s.ends_at, s.max_slots, s.min_level, s.max_level, s.total_cost_vnd,
    s.visibility, s.status, s.cancel_cutoff_minutes,
    cnt.joined, cnt.waiting,
    public.session_cost_per_person(s.total_cost_vnd, cnt.joined),
    public.session_cost_per_person(s.total_cost_vnd, s.max_slots),
    mine.status, public.can_manage_session(s.id)
  from public.play_sessions s
  join public.courts ct on ct.id = s.court_id
  left join public.clubs c on c.id = s.club_id
  left join public.profiles h on h.id = s.host_id
  left join public.session_participants mine on mine.session_id = s.id and mine.user_id = (select auth.uid())
  cross join lateral (
    select count(*) filter (where p.status = 'joined')::int as joined,
           count(*) filter (where p.status = 'waitlist')::int as waiting
    from public.session_participants p where p.session_id = s.id) cnt
  where (p_session is null or s.id = p_session)
    and (p_club is null or s.club_id = p_club)
    and s.starts_at >= coalesce(p_from, now())
    and (not coalesce(p_mine, false) or mine.status in ('joined', 'waitlist'))
  order by s.starts_at, s.id
  limit least(greatest(coalesce(p_limit, 20), 1), 50) offset greatest(coalesce(p_offset, 0), 0);
$$;
grant execute on function public.list_sessions(uuid, timestamptz, boolean, integer, integer, uuid) to authenticated;

-- ===== reminders: in-app notifications 24h and 2h before the start =====
create table public.session_reminders_sent (
  session_id uuid not null references public.play_sessions (id) on delete cascade,
  kind       text not null check (kind in ('24h', '2h')),
  sent_at    timestamptz not null default now(),
  primary key (session_id, kind)
);
alter table public.session_reminders_sent enable row level security;
revoke all on public.session_reminders_sent from public, anon, authenticated;

-- Called every 10 minutes (pg_cron below, or the service role). Each (session, kind) is sent at most once.
-- A session created inside a reminder window gets that reminder at its first run, which is harmless.
create or replace function public.send_session_reminders(p_now timestamptz default now())
returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  r record;
  sent integer := 0;
begin
  for r in
    select s.id, s.title, s.starts_at, k.kind, ct.name as court_name
    from public.play_sessions s
    join public.courts ct on ct.id = s.court_id
    cross join (values ('24h', interval '24 hours'), ('2h', interval '2 hours')) k (kind, lead)
    where s.status = 'open' and s.starts_at > p_now and s.starts_at <= p_now + k.lead
      and not exists (select 1 from public.session_reminders_sent x where x.session_id = s.id and x.kind = k.kind)
      -- Do not send the 24h reminder once the 2h window is open.
      and (k.kind = '2h' or s.starts_at > p_now + interval '2 hours')
  loop
    insert into public.session_reminders_sent (session_id, kind) values (r.id, r.kind) on conflict do nothing;
    if found then
      perform public.create_notification(p.user_id, 'session_reminder', null,
        jsonb_build_object('event', 'reminder_' || r.kind, 'session_id', r.id,
                           'starts_at', r.starts_at, 'court', r.court_name, 'title', coalesce(r.title, r.court_name)))
      from public.session_participants p where p.session_id = r.id and p.status = 'joined';
      sent := sent + 1;
    end if;
  end loop;
  return sent;
end;
$$;
revoke all on function public.send_session_reminders(timestamptz) from public, anon, authenticated;
grant execute on function public.send_session_reminders(timestamptz) to service_role;

do $$
begin
  create extension if not exists pg_cron;
  perform cron.schedule('session-reminders', '*/10 * * * *', 'select public.send_session_reminders()');
exception when others then
  raise notice 'pg_cron unavailable (%); schedule public.send_session_reminders() externally', sqlerrm;
end $$;

-- ===== match results =====
create table public.session_matches (
  id           uuid primary key default gen_random_uuid(),
  session_id   uuid not null references public.play_sessions (id) on delete cascade,
  recorded_by  uuid not null references public.profiles (id) on delete cascade,
  status       text not null default 'pending' check (status in ('pending', 'confirmed', 'disputed')),
  confirmed_by uuid references public.profiles (id) on delete set null,
  created_at   timestamptz not null default now(),
  resolved_at  timestamptz
);
create index session_matches_session_idx on public.session_matches (session_id, created_at);

create table public.match_players (
  match_id uuid not null references public.session_matches (id) on delete cascade,
  user_id  uuid not null references public.profiles (id) on delete cascade,
  side     text not null check (side in ('a', 'b')),
  primary key (match_id, user_id)
);
create index match_players_user_idx on public.match_players (user_id);

create table public.match_games (
  match_id uuid not null references public.session_matches (id) on delete cascade,
  game_no  smallint not null check (game_no between 1 and 3),
  score_a  smallint not null check (score_a between 0 and 30),
  score_b  smallint not null check (score_b between 0 and 30),
  primary key (match_id, game_no)
);

alter table public.session_matches enable row level security;
alter table public.match_players enable row level security;
alter table public.match_games enable row level security;
create policy session_matches_select on public.session_matches for select to authenticated
  using (public.can_view_session(session_id));
create policy match_players_select on public.match_players for select to authenticated
  using (exists (select 1 from public.session_matches m where m.id = match_id and public.can_view_session(m.session_id)));
create policy match_games_select on public.match_games for select to authenticated
  using (exists (select 1 from public.session_matches m where m.id = match_id and public.can_view_session(m.session_id)));
revoke all on public.session_matches, public.match_players, public.match_games from anon, authenticated;
grant select on public.session_matches, public.match_players, public.match_games to authenticated;

-- A finished badminton game: first to 21 win by 2, capped at 30 (30-29 allowed).
create or replace function public.valid_badminton_game(a integer, b integer)
returns boolean
language sql immutable parallel safe
as $$
  select a <> b and (
    (greatest(a, b) = 21 and least(a, b) <= 19)
    or (greatest(a, b) between 22 and 29 and greatest(a, b) - least(a, b) = 2)
    or (greatest(a, b) = 30 and least(a, b) in (28, 29))
  );
$$;
grant execute on function public.valid_badminton_game(integer, integer) to authenticated;

-- Records a result for players of a started session. Only participants may record, and the recorder must
-- be one of the players. The result stays 'pending' (excluded from rating input) until an opponent confirms.
-- p_games: [{"a": 21, "b": 15}, ...] (1-3 games).
create or replace function public.record_match(
  p_session uuid, p_side_a uuid[], p_side_b uuid[], p_games jsonb
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.assert_active_user();
  s public.play_sessions;
  mid uuid;
  g jsonb;
  n integer := 0;
  uid uuid;
begin
  select * into s from public.play_sessions where id = p_session;
  if not found or not public.can_view_session(p_session) or s.status <> 'open' then
    raise exception 'session not found' using errcode = 'P0002';
  end if;
  if s.starts_at > now() then
    raise exception 'results can only be recorded after the session starts' using errcode = '23514';
  end if;
  if coalesce(cardinality(p_side_a), 0) not between 1 and 2 or cardinality(p_side_a) <> coalesce(cardinality(p_side_b), 0) then
    raise exception 'each side needs 1 or 2 players, equal on both sides' using errcode = '22023';
  end if;
  if exists (select 1 from unnest(p_side_a) a join unnest(p_side_b) b on a = b) then
    raise exception 'a player cannot be on both sides' using errcode = '22023';
  end if;
  if (select count(distinct u) from unnest(p_side_a || p_side_b) u) <> cardinality(p_side_a) * 2 then
    raise exception 'duplicate players' using errcode = '22023';
  end if;
  if not (me = any (p_side_a || p_side_b)) then
    raise exception 'you must be one of the players' using errcode = '42501';
  end if;
  foreach uid in array (p_side_a || p_side_b) loop
    if not exists (select 1 from public.session_participants
                   where session_id = p_session and user_id = uid and status = 'joined') then
      raise exception 'all players must have joined the session' using errcode = '22023';
    end if;
  end loop;
  if jsonb_typeof(p_games) <> 'array' or jsonb_array_length(p_games) not between 1 and 3 then
    raise exception 'record 1 to 3 games' using errcode = '22023';
  end if;
  for g in select * from jsonb_array_elements(p_games) loop
    if not public.valid_badminton_game((g ->> 'a')::int, (g ->> 'b')::int) then
      raise exception 'invalid game score' using errcode = '22023';
    end if;
  end loop;
  if (select count(*) from public.session_matches
      where session_id = p_session and recorded_by = me and status = 'pending') >= 10 then
    raise exception 'too many unconfirmed results' using errcode = 'P0429';
  end if;

  insert into public.session_matches (session_id, recorded_by) values (p_session, me) returning id into mid;
  insert into public.match_players (match_id, user_id, side)
  select mid, u, 'a' from unnest(p_side_a) u
  union all select mid, u, 'b' from unnest(p_side_b) u;
  for g in select * from jsonb_array_elements(p_games) loop
    n := n + 1;
    insert into public.match_games (match_id, game_no, score_a, score_b)
    values (mid, n, (g ->> 'a')::int, (g ->> 'b')::int);
  end loop;
  -- Ask the opponents to confirm.
  for uid in
    select mp.user_id from public.match_players mp where mp.match_id = mid
      and mp.side <> (select side from public.match_players where match_id = mid and user_id = me)
  loop
    perform public.create_notification(uid, 'session_reminder', me,
      jsonb_build_object('event', 'match_confirm', 'match_id', mid, 'session_id', p_session));
  end loop;
  return mid;
end;
$$;

-- An opponent of the recorder confirms (or disputes) a pending result.
create or replace function public.resolve_match(p_match uuid, p_confirm boolean)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.assert_active_user();
  m public.session_matches;
  my_side text;
  rec_side text;
begin
  select * into m from public.session_matches where id = p_match for update;
  if not found then raise exception 'match not found' using errcode = 'P0002'; end if;
  select side into my_side from public.match_players where match_id = p_match and user_id = me;
  select side into rec_side from public.match_players where match_id = p_match and user_id = m.recorded_by;
  if my_side is null or my_side = rec_side then
    raise exception 'only an opponent of the recorder can confirm or dispute' using errcode = '42501';
  end if;
  if m.status <> 'pending' then
    raise exception 'result already %', m.status using errcode = '23514';
  end if;
  update public.session_matches
  set status = case when p_confirm then 'confirmed' else 'disputed' end, confirmed_by = me, resolved_at = now()
  where id = p_match;
  perform public.create_notification(m.recorded_by, 'session_reminder', me,
    jsonb_build_object('event', case when p_confirm then 'match_confirmed' else 'match_disputed' end,
                       'match_id', p_match, 'session_id', m.session_id));
end;
$$;

-- The recorder can withdraw a result that is not confirmed yet (typo fix = delete + record again).
create or replace function public.delete_match(p_match uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare me uuid := public.assert_active_user();
begin
  delete from public.session_matches where id = p_match and recorded_by = me and status in ('pending', 'disputed');
  if not found then raise exception 'cannot delete this result' using errcode = '42501'; end if;
end;
$$;

-- R2 rating input: confirmed results only, one row per player with the outcome from their side.
-- Pending and disputed results never appear here.
create view public.rating_input_matches with (security_invoker = true) as
select m.id as match_id, m.session_id, m.resolved_at as confirmed_at, mp.user_id, mp.side,
  (select count(*) from public.match_games g where g.match_id = m.id
     and ((mp.side = 'a' and g.score_a > g.score_b) or (mp.side = 'b' and g.score_b > g.score_a)))::int as games_won,
  (select count(*) from public.match_games g where g.match_id = m.id
     and ((mp.side = 'a' and g.score_a < g.score_b) or (mp.side = 'b' and g.score_b < g.score_a)))::int as games_lost
from public.session_matches m
join public.match_players mp on mp.match_id = m.id
where m.status = 'confirmed';
grant select on public.rating_input_matches to authenticated;

-- ===== grants for the RPCs =====
revoke all on function
  public.create_club(text, text, text, text, text), public.join_club(uuid), public.leave_club(uuid),
  public.review_club_member(uuid, uuid, boolean), public.set_club_member_role(uuid, uuid, text),
  public.remove_club_member(uuid, uuid),
  public.list_clubs(text, text, text, boolean, integer, integer),
  public.create_session(uuid, timestamptz, timestamptz, integer, uuid, text, text, smallint, smallint, integer, text, integer),
  public.join_session(uuid), public.leave_session(uuid), public.cancel_session(uuid),
  public.record_match(uuid, uuid[], uuid[], jsonb), public.resolve_match(uuid, boolean), public.delete_match(uuid)
from public, anon;
grant execute on function
  public.create_club(text, text, text, text, text), public.join_club(uuid), public.leave_club(uuid),
  public.review_club_member(uuid, uuid, boolean), public.set_club_member_role(uuid, uuid, text),
  public.remove_club_member(uuid, uuid),
  public.list_clubs(text, text, text, boolean, integer, integer),
  public.create_session(uuid, timestamptz, timestamptz, integer, uuid, text, text, smallint, smallint, integer, text, integer),
  public.join_session(uuid), public.leave_session(uuid), public.cancel_session(uuid),
  public.record_match(uuid, uuid[], uuid[], jsonb), public.resolve_match(uuid, boolean), public.delete_match(uuid)
to authenticated;
