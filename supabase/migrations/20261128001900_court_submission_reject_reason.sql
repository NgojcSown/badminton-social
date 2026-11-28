-- ITA-81: admins record why a court suggestion was rejected.
alter table public.court_submissions
  add column reject_reason text check (char_length(reject_reason) <= 500);

drop function public.review_court_submission(uuid, boolean);

create function public.review_court_submission(p_id uuid, p_approve boolean, p_reason text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.court_submissions;
  new_court uuid;
begin
  if not public.is_admin() then
    raise exception 'admin role required' using errcode = '42501';
  end if;
  select * into s from public.court_submissions where id = p_id for update;
  if not found then raise exception 'submission not found' using errcode = 'P0002'; end if;
  if s.status <> 'pending' then raise exception 'submission already handled' using errcode = '22023'; end if;

  if p_approve then
    if s.lat is null then
      raise exception 'coordinates required to approve' using errcode = '22023';
    end if;
    insert into public.courts (name, address, province_code, district_code, lat, lng, phone, zalo, status, created_by)
    values (s.name, s.address, s.province_code, s.district_code, s.lat, s.lng, s.phone, s.zalo, 'draft', s.submitter_id)
    returning id into new_court;
  end if;

  update public.court_submissions
  set status = case when p_approve then 'approved' else 'rejected' end,
      court_id = new_court, handled_by = (select auth.uid()), handled_at = now(),
      reject_reason = case when p_approve then null else nullif(btrim(p_reason), '') end
  where id = p_id;
  return new_court;
end;
$$;
revoke all on function public.review_court_submission(uuid, boolean, text) from public, anon;
grant execute on function public.review_court_submission(uuid, boolean, text) to authenticated;
