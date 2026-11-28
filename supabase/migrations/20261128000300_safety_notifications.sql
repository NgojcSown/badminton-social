-- M5: notifications inbox, block user, reports + moderation, audit log, account deletion support.
-- Content tables (posts, comments, messages, sessions) arrive in later milestones; their triggers call
-- public.create_notification(). Reports/moderation reference content by (target_type, target_id).

-- ===== roles & bans =====
alter table public.profiles drop constraint profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check check (role in ('user', 'moderator', 'admin'));
alter table public.profiles add column banned_at timestamptz;

create or replace function public.is_moderator()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role in ('moderator', 'admin') and p.banned_at is null
  );
$$;
revoke all on function public.is_moderator() from public, anon;
grant execute on function public.is_moderator() to authenticated;

-- ===== blocks =====
create table public.user_blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
alter table public.user_blocks enable row level security;
create policy user_blocks_select_own on public.user_blocks
  for select to authenticated using ((select auth.uid()) = blocker_id);
create policy user_blocks_insert_own on public.user_blocks
  for insert to authenticated with check ((select auth.uid()) = blocker_id);
create policy user_blocks_delete_own on public.user_blocks
  for delete to authenticated using ((select auth.uid()) = blocker_id);
revoke all on public.user_blocks from anon, authenticated;
grant select, insert, delete on public.user_blocks to authenticated;

-- True when either user has blocked the other. Content queries/triggers use it to hide interactions.
create or replace function public.is_blocked_between(a uuid, b uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_blocks
    where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a)
  );
$$;
revoke all on function public.is_blocked_between(uuid, uuid) from public, anon;
grant execute on function public.is_blocked_between(uuid, uuid) to authenticated;

-- ===== notifications =====
create table public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  actor_id   uuid references public.profiles (id) on delete set null,
  type       text not null check (type in ('invite', 'session_reminder', 'comment', 'like', 'message', 'warning')),
  data       jsonb not null default '{}'::jsonb,
  read_at    timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_created_idx on public.notifications (user_id, created_at desc);
create index notifications_user_unread_idx on public.notifications (user_id) where read_at is null;

alter table public.notifications enable row level security;
create policy notifications_select_own on public.notifications
  for select to authenticated using ((select auth.uid()) = user_id);
create policy notifications_update_own on public.notifications
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy notifications_delete_own on public.notifications
  for delete to authenticated using ((select auth.uid()) = user_id);
revoke all on public.notifications from anon, authenticated;
grant select, delete on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

create table public.notification_preferences (
  user_id uuid not null references public.profiles (id) on delete cascade,
  type    text not null check (type in ('invite', 'session_reminder', 'comment', 'like', 'message')),
  enabled boolean not null default true,
  primary key (user_id, type)
);
alter table public.notification_preferences enable row level security;
create policy notification_preferences_own on public.notification_preferences
  for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.notification_preferences from anon, authenticated;
grant select, insert, update, delete on public.notification_preferences to authenticated;

-- Internal entry point for triggers (invites, reminders, comments, likes, messages) and moderation.
-- Skips self-notifications, blocked pairs and types the recipient disabled. 'warning' is never optional.
create or replace function public.create_notification(
  p_user_id uuid, p_type text, p_actor_id uuid default null, p_data jsonb default '{}'::jsonb
) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_id uuid;
begin
  if p_actor_id is not null and (p_actor_id = p_user_id or public.is_blocked_between(p_user_id, p_actor_id)) then
    return null;
  end if;
  if p_type <> 'warning' and exists (
    select 1 from public.notification_preferences
    where user_id = p_user_id and type = p_type and not enabled
  ) then
    return null;
  end if;
  insert into public.notifications (user_id, actor_id, type, data)
  values (p_user_id, p_actor_id, p_type, coalesce(p_data, '{}'::jsonb))
  returning id into new_id;
  return new_id;
end;
$$;
revoke all on function public.create_notification(uuid, text, uuid, jsonb) from public, anon, authenticated;

alter publication supabase_realtime add table public.notifications;
alter table public.notifications replica identity full;

-- ===== reports, moderation, audit log =====
create table public.reports (
  id          uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles (id) on delete set null,
  target_type text not null check (target_type in ('user', 'post', 'comment', 'message')),
  target_id   uuid not null,
  target_user_id uuid references public.profiles (id) on delete set null,
  reason      text not null check (reason in ('spam', 'harassment', 'inappropriate', 'other')),
  details     text check (char_length(details) <= 1000),
  status      text not null default 'open' check (status in ('open', 'actioned', 'dismissed')),
  handled_by  uuid references public.profiles (id) on delete set null,
  handled_at  timestamptz,
  created_at  timestamptz not null default now()
);
create index reports_status_created_idx on public.reports (status, created_at desc);
alter table public.reports enable row level security;
create policy reports_insert_own on public.reports
  for insert to authenticated
  with check ((select auth.uid()) = reporter_id and status = 'open' and handled_by is null);
create policy reports_select_own_or_mod on public.reports
  for select to authenticated using ((select auth.uid()) = reporter_id or public.is_moderator());
revoke all on public.reports from anon, authenticated;
grant select on public.reports to authenticated;
grant insert (reporter_id, target_type, target_id, target_user_id, reason, details) on public.reports to authenticated;

-- Moderation state of content. Content queries (later milestones) must exclude status hidden/removed.
create table public.moderated_content (
  target_type text not null check (target_type in ('post', 'comment', 'message')),
  target_id   uuid not null,
  status      text not null check (status in ('hidden', 'removed')),
  created_at  timestamptz not null default now(),
  primary key (target_type, target_id)
);
alter table public.moderated_content enable row level security;
create policy moderated_content_select on public.moderated_content
  for select to authenticated using (true);
revoke all on public.moderated_content from anon, authenticated;
grant select on public.moderated_content to authenticated;

create table public.admin_actions (
  id          uuid primary key default gen_random_uuid(),
  actor_id    uuid references public.profiles (id) on delete set null,
  action      text not null check (action in ('dismiss', 'hide_content', 'remove_content', 'warn_user', 'ban_user', 'unban_user')),
  report_id   uuid references public.reports (id) on delete set null,
  target_type text,
  target_id   uuid,
  note        text,
  created_at  timestamptz not null default now()
);
alter table public.admin_actions enable row level security;
create policy admin_actions_select_mod on public.admin_actions
  for select to authenticated using (public.is_moderator());
revoke all on public.admin_actions from anon, authenticated;
grant select on public.admin_actions to authenticated;

-- Single entry point for moderator actions: checks the role, applies the action, writes the audit row.
create or replace function public.moderate(
  p_action text, p_report_id uuid default null,
  p_target_type text default null, p_target_id uuid default null,
  p_target_user_id uuid default null, p_note text default null
) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := (select auth.uid());
  rep public.reports;
  t_type text := p_target_type;
  t_id uuid := p_target_id;
  t_user uuid := p_target_user_id;
  action_id uuid;
begin
  if not public.is_moderator() then
    raise exception 'moderator role required' using errcode = '42501';
  end if;

  if p_report_id is not null then
    select * into rep from public.reports where id = p_report_id for update;
    if not found then raise exception 'report not found' using errcode = 'P0002'; end if;
    t_type := coalesce(t_type, rep.target_type);
    t_id := coalesce(t_id, rep.target_id);
    t_user := coalesce(t_user, rep.target_user_id, case when rep.target_type = 'user' then rep.target_id end);
  end if;

  case p_action
    when 'dismiss' then null;
    when 'hide_content', 'remove_content' then
      if t_type is null or t_type = 'user' or t_id is null then
        raise exception 'content target required' using errcode = '22023';
      end if;
      insert into public.moderated_content (target_type, target_id, status)
      values (t_type, t_id, case p_action when 'hide_content' then 'hidden' else 'removed' end)
      on conflict (target_type, target_id) do update set status = excluded.status;
    when 'warn_user' then
      if t_user is null then raise exception 'target user required' using errcode = '22023'; end if;
      perform public.create_notification(t_user, 'warning', null,
        jsonb_build_object('note', p_note, 'report_id', p_report_id));
    when 'ban_user', 'unban_user' then
      if t_user is null then raise exception 'target user required' using errcode = '22023'; end if;
      if t_user = actor then raise exception 'cannot moderate yourself' using errcode = '22023'; end if;
      update public.profiles
        set banned_at = case p_action when 'ban_user' then now() else null end
        where id = t_user;
      -- GoTrue refuses sign-in and token refresh while banned_until is in the future.
      update auth.users
        set banned_until = case p_action when 'ban_user' then 'infinity'::timestamptz else null end
        where id = t_user;
    else
      raise exception 'unknown action %', p_action using errcode = '22023';
  end case;

  insert into public.admin_actions (actor_id, action, report_id, target_type, target_id, note)
  values (actor, p_action, p_report_id, coalesce(t_type, case when t_user is not null then 'user' end),
          coalesce(t_id, t_user), p_note)
  returning id into action_id;

  if p_report_id is not null then
    update public.reports
      set status = case p_action when 'dismiss' then 'dismissed' else 'actioned' end,
          handled_by = actor, handled_at = now()
      where id = p_report_id;
  end if;
  return action_id;
end;
$$;
revoke all on function public.moderate(text, uuid, text, uuid, uuid, text) from public, anon;
grant execute on function public.moderate(text, uuid, text, uuid, uuid, text) to authenticated;

-- ===== account deletion support =====
-- The delete-account Edge Function (service role) lists the user's storage objects with this, removes
-- them through the Storage API, then deletes the auth user. profiles, notifications, blocks, preferences
-- cascade from auth.users; reports/audit rows keep their content but lose the link to the user.
create or replace function public.storage_objects_of(p_user_id uuid)
returns table (bucket_id text, name text)
language sql
stable
security definer
set search_path = ''
as $$
  select o.bucket_id, o.name from storage.objects o where o.owner_id = p_user_id::text;
$$;
revoke all on function public.storage_objects_of(uuid) from public, anon, authenticated;
grant execute on function public.storage_objects_of(uuid) to service_role;
