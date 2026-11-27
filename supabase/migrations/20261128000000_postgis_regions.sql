-- PostGIS (courts/clubs geo queries in later milestones) and the regions reference table.
create extension if not exists postgis with schema extensions;

-- One row per district. Province data is denormalised: only Hà Nội and TP.HCM exist in R1.
create table public.regions (
  district_code    text primary key,
  province_code    text not null,
  province_name_vi text not null,
  province_name_en text not null,
  district_name_vi text not null,
  district_name_en text not null,
  unique (province_code, district_code)
);

create index regions_province_code_idx on public.regions (province_code);

alter table public.regions enable row level security;

create policy regions_public_read on public.regions
  for select to anon, authenticated using (true);

revoke all on public.regions from anon, authenticated;
grant select on public.regions to anon, authenticated;
