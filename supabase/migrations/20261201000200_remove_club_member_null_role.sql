-- ITA-379 D1: remove_club_member let a caller who is not an active member of the club through.
-- my_role is NULL for them, `NULL not in (...)` is NULL, so the guard never raised.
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
  if my_role is null or my_role not in ('owner', 'admin') then raise exception 'club admins only' using errcode = '42501'; end if;
  if target_role is null then return; end if;
  if target_role = 'owner' or (target_role = 'admin' and my_role <> 'owner') then
    raise exception 'not allowed to remove this member' using errcode = '42501';
  end if;
  delete from public.club_members where club_id = p_club and user_id = p_user;
  perform public.session_leave_for_club(p_club, p_user);
end;
$$;
