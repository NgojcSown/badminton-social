-- ITA-376: moderators cannot act on admins/moderators; reporter cannot choose target_user_id.

-- Reported user is derived from the target, never taken from the client.
create or replace function public.reports_set_target_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- Trusted callers (seed, service role, no end-user JWT) keep what they pass.
  if (select auth.uid()) is null then return new; end if;
  new.target_user_id := case new.target_type
    when 'user' then new.target_id
    when 'post' then (select author_id from public.posts where id = new.target_id)
    when 'comment' then (select author_id from public.post_comments where id = new.target_id)
    when 'message' then (select sender_id from public.messages where id = new.target_id)
  end;
  return new;
end;
$$;
revoke all on function public.reports_set_target_user() from public, anon, authenticated;
create trigger reports_set_target_user before insert on public.reports
  for each row execute function public.reports_set_target_user();

-- moderate(): role hierarchy for user-targeted actions. Admin may act on role 'user' and 'moderator';
-- moderator only on role 'user'; nobody on an admin (explicit: no admin-on-admin).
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
  actor_role text;
  t_role text;
begin
  if not public.is_moderator() then
    raise exception 'moderator role required' using errcode = '42501';
  end if;
  select role into actor_role from public.profiles where id = actor;

  if p_report_id is not null then
    select * into rep from public.reports where id = p_report_id for update;
    if not found then raise exception 'report not found' using errcode = 'P0002'; end if;
    t_type := coalesce(t_type, rep.target_type);
    t_id := coalesce(t_id, rep.target_id);
    t_user := coalesce(t_user, rep.target_user_id, case when rep.target_type = 'user' then rep.target_id end);
  end if;

  if p_action in ('warn_user', 'ban_user', 'unban_user') and t_user is not null and t_user <> actor then
    select role into t_role from public.profiles where id = t_user;
    if t_role = 'admin' or (t_role = 'moderator' and actor_role <> 'admin') then
      raise exception 'insufficient role to act on this user' using errcode = '42501';
    end if;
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
