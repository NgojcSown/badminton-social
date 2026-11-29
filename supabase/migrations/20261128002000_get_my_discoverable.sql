-- ITA-150: clients could save the partner-search opt-out but not read it back (profiles.discoverable has
-- UPDATE but no SELECT grant, so the web toggle got a 403 and always showed "on").
-- Reading only the caller's own flag through an RPC keeps other users' opt-out state private.
create or replace function public.get_my_discoverable()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select discoverable from public.profiles where id = (select auth.uid());
$$;
revoke all on function public.get_my_discoverable() from public, anon;
grant execute on function public.get_my_discoverable() to authenticated;
