-- M3: courts. Public reads published rows only; only admins write (RLS). Sample rows are flagged is_sample.

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin' and p.banned_at is null
  );
$$;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

create table public.courts (
  id            uuid primary key default gen_random_uuid(),
  name          text not null check (char_length(btrim(name)) between 1 and 120),
  address       text not null check (char_length(btrim(address)) between 1 and 250),
  province_code text not null,
  district_code text not null,
  lat           double precision not null check (lat between -90 and 90),
  lng           double precision not null check (lng between -180 and 180),
  -- PostGIS point derived from lat/lng so clients never deal with EWKB.
  location      extensions.geography(Point, 4326) generated always as
                  (extensions.st_point(lng, lat)::extensions.geography) stored,
  -- {"mon": {"open": "05:30", "close": "22:00"}, ...}; a missing/null day means closed.
  opening_hours jsonb not null default '{}'::jsonb check (jsonb_typeof(opening_hours) = 'object'),
  price_min_vnd integer check (price_min_vnd >= 0),
  price_max_vnd integer check (price_max_vnd >= 0),
  phone         text,
  zalo          text,
  court_count   integer not null default 1 check (court_count between 1 and 100),
  photos        text[] not null default '{}',
  status        text not null default 'draft' check (status in ('draft', 'published')),
  is_sample     boolean not null default false,
  created_by    uuid references public.profiles (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  foreign key (province_code, district_code) references public.regions (province_code, district_code),
  check (price_max_vnd is null or price_min_vnd is null or price_max_vnd >= price_min_vnd)
);

create index courts_location_idx on public.courts using gist (location);
create index courts_district_idx on public.courts (province_code, district_code) where status = 'published';

create or replace function public.courts_touch()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
create trigger courts_touch before update on public.courts
  for each row execute function public.courts_touch();

alter table public.courts enable row level security;

create policy courts_select_published on public.courts
  for select to anon, authenticated using (status = 'published');
create policy courts_select_admin on public.courts
  for select to authenticated using ((select public.is_admin()));
create policy courts_insert_admin on public.courts
  for insert to authenticated with check ((select public.is_admin()));
create policy courts_update_admin on public.courts
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy courts_delete_admin on public.courts
  for delete to authenticated using ((select public.is_admin()));

revoke all on public.courts from anon, authenticated;
grant select on public.courts to anon, authenticated;
grant insert, update, delete on public.courts to authenticated;

-- Duplicate warning: same name (case/space-insensitive) within 200 m. Runs as the caller, so RLS applies
-- (admins see drafts too). `except_id` lets the editor exclude the court being edited.
create or replace function public.find_duplicate_courts(
  p_name text, p_lat double precision, p_lng double precision, except_id uuid default null
)
returns setof public.courts
language sql
stable
set search_path = ''
as $$
  select c.* from public.courts c
  where lower(btrim(c.name)) = lower(btrim(p_name))
    and (except_id is null or c.id <> except_id)
    and extensions.st_dwithin(c.location, extensions.st_point(p_lng, p_lat)::extensions.geography, 200);
$$;
revoke all on function public.find_duplicate_courts(text, double precision, double precision, uuid) from public, anon;
grant execute on function public.find_duplicate_courts(text, double precision, double precision, uuid) to authenticated;

-- Photos: public read, admin write; objects live under "<court id>/...".
insert into storage.buckets (id, name, public) values ('court-photos', 'court-photos', true)
on conflict (id) do nothing;
create policy court_photos_insert_admin on storage.objects
  for insert to authenticated with check (bucket_id = 'court-photos' and (select public.is_admin()));
create policy court_photos_update_admin on storage.objects
  for update to authenticated using (bucket_id = 'court-photos' and (select public.is_admin()));
create policy court_photos_delete_admin on storage.objects
  for delete to authenticated using (bucket_id = 'court-photos' and (select public.is_admin()));
