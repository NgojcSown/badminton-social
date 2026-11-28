-- M5 (courts): reviews (1 per user per court, editable), rating aggregate on courts, review reports,
-- and user court submissions that only admins (and the submitter) can see until approved.

-- ===== reports / moderation can target reviews =====
alter table public.reports drop constraint reports_target_type_check;
alter table public.reports
  add constraint reports_target_type_check
  check (target_type in ('user', 'post', 'comment', 'message', 'review'));
alter table public.moderated_content drop constraint moderated_content_target_type_check;
alter table public.moderated_content
  add constraint moderated_content_target_type_check
  check (target_type in ('post', 'comment', 'message', 'review'));

-- ===== rating aggregate on courts =====
alter table public.courts
  add column rating_avg numeric(3, 2),
  add column rating_count integer not null default 0;

-- ===== reviews =====
create table public.court_reviews (
  id         uuid primary key default gen_random_uuid(),
  court_id   uuid not null references public.courts (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  rating     smallint not null check (rating between 1 and 5),
  body       text check (body is null or char_length(body) <= 2000),
  photos     text[] not null default '{}' check (cardinality(photos) <= 3),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- One review per user per court; editing updates this row.
  unique (court_id, user_id)
);
create index court_reviews_court_created_idx on public.court_reviews (court_id, created_at desc);

create or replace function public.court_reviews_touch()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
create trigger court_reviews_touch before update on public.court_reviews
  for each row execute function public.court_reviews_touch();

-- Recomputes courts.rating_avg / rating_count. SECURITY DEFINER because users cannot update courts.
create or replace function public.refresh_court_rating(p_court_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.courts c
  set rating_avg = s.avg_rating, rating_count = s.cnt
  from (
    select round(avg(rating)::numeric, 2) as avg_rating, count(*)::int as cnt
    from public.court_reviews where court_id = p_court_id
  ) s
  where c.id = p_court_id;
$$;
revoke all on function public.refresh_court_rating(uuid) from public, anon, authenticated;

create or replace function public.court_reviews_rating_sync()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- court_id is not updatable by users, so old/new always refer to the same court.
  perform public.refresh_court_rating(coalesce(new.court_id, old.court_id));
  return null;
end;
$$;
revoke all on function public.court_reviews_rating_sync() from public, anon, authenticated;
create trigger court_reviews_rating_sync after insert or update or delete on public.court_reviews
  for each row execute function public.court_reviews_rating_sync();

alter table public.court_reviews enable row level security;
-- Readable on published courts unless a moderator hid/removed the review (authors still see their own).
create policy court_reviews_select on public.court_reviews
  for select to anon, authenticated
  using (
    exists (select 1 from public.courts c where c.id = court_id and c.status = 'published')
    and (
      not exists (
        select 1 from public.moderated_content m where m.target_type = 'review' and m.target_id = court_reviews.id
      )
      or user_id = (select auth.uid())
    )
  );
create policy court_reviews_insert_own on public.court_reviews
  for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.courts c where c.id = court_id and c.status = 'published')
  );
create policy court_reviews_update_own on public.court_reviews
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy court_reviews_delete_own on public.court_reviews
  for delete to authenticated using ((select auth.uid()) = user_id);

revoke all on public.court_reviews from anon, authenticated;
grant select on public.court_reviews to anon, authenticated;
grant insert (court_id, user_id, rating, body, photos) on public.court_reviews to authenticated;
grant update (rating, body, photos) on public.court_reviews to authenticated;
grant delete on public.court_reviews to authenticated;

-- Review photos: public read, upload only into the caller's own folder "<user id>/...".
insert into storage.buckets (id, name, public) values ('review-photos', 'review-photos', true)
on conflict (id) do nothing;
create policy review_photos_insert_own on storage.objects
  for insert to authenticated
  with check (bucket_id = 'review-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy review_photos_update_own on storage.objects
  for update to authenticated
  using (bucket_id = 'review-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy review_photos_delete_own on storage.objects
  for delete to authenticated
  using (bucket_id = 'review-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ===== user court submissions ("Suggest a court") =====
create table public.court_submissions (
  id            uuid primary key default gen_random_uuid(),
  submitter_id  uuid not null references public.profiles (id) on delete cascade,
  name          text not null check (char_length(btrim(name)) between 1 and 120),
  address       text not null check (char_length(btrim(address)) between 1 and 250),
  province_code text not null,
  district_code text not null,
  lat           double precision check (lat between -90 and 90),
  lng           double precision check (lng between -180 and 180),
  phone         text check (char_length(phone) <= 30),
  zalo          text check (char_length(zalo) <= 30),
  notes         text check (char_length(notes) <= 1000),
  status        text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  court_id      uuid references public.courts (id) on delete set null,
  handled_by    uuid references public.profiles (id) on delete set null,
  handled_at    timestamptz,
  created_at    timestamptz not null default now(),
  foreign key (province_code, district_code) references public.regions (province_code, district_code),
  check ((lat is null) = (lng is null))
);
create index court_submissions_status_idx on public.court_submissions (status, created_at);

alter table public.court_submissions enable row level security;
-- Visible to admins and to the person who submitted it; nobody else (not even once approved: the
-- resulting court is a normal draft/published court).
create policy court_submissions_select on public.court_submissions
  for select to authenticated
  using ((select public.is_admin()) or (select auth.uid()) = submitter_id);
create policy court_submissions_insert_own on public.court_submissions
  for insert to authenticated
  with check ((select auth.uid()) = submitter_id and status = 'pending');
revoke all on public.court_submissions from anon, authenticated;
grant select on public.court_submissions to authenticated;
grant insert (submitter_id, name, address, province_code, district_code, lat, lng, phone, zalo, notes)
  on public.court_submissions to authenticated;

-- Admin decision. Approval creates a DRAFT court (an admin still reviews and publishes it in the editor).
create or replace function public.review_court_submission(p_id uuid, p_approve boolean)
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
      court_id = new_court, handled_by = (select auth.uid()), handled_at = now()
  where id = p_id;
  return new_court;
end;
$$;
revoke all on function public.review_court_submission(uuid, boolean) from public, anon;
grant execute on function public.review_court_submission(uuid, boolean) to authenticated;
