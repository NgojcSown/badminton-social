create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  display_name  text,
  avatar_path   text,
  locale        text not null default 'vi' check (locale in ('vi', 'en')),
  province_code text,
  district_code text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint profiles_district_needs_province check (district_code is null or province_code is not null),
  constraint profiles_region_fkey foreign key (province_code, district_code)
    references public.regions (province_code, district_code)
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Create the profile when an auth user signs up. Locale and display name come from
-- raw_user_meta_data; anything other than 'en' falls back to the default 'vi'.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, locale)
  values (
    new.id,
    nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''),
    case when new.raw_user_meta_data ->> 'locale' = 'en' then 'en' else 'vi' end
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;

-- All profile columns are public fields: any signed-in user can read them.
create policy profiles_read_authenticated on public.profiles
  for select to authenticated using (true);

-- Only the owner can update their own row. Rows are created by the trigger and
-- removed by the auth.users cascade, so there are no insert/delete policies.
create policy profiles_update_own on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (display_name, avatar_path, locale, province_code, district_code)
  on public.profiles to authenticated;
