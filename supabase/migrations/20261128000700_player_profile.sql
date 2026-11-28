-- Player profile (ITA-23): level, play style, bio, privacy, follows, avatar limits.
-- No exact location is stored anywhere on profiles: only province/district codes (already there).

alter table public.profiles
  add column skill_level  smallint check (skill_level between 1 and 7),
  add column play_style   text check (play_style in ('singles', 'doubles', 'mixed')),
  add column handedness   text check (handedness in ('right', 'left', 'both')),
  add column bio          text check (bio is null or char_length(bio) <= 280),
  add column visibility   text not null default 'public' check (visibility in ('public', 'members')),
  add column show_district boolean not null default true,
  -- An avatar must live in the owner's own folder of the avatars bucket.
  add constraint profiles_avatar_own_folder check (avatar_path is null or avatar_path like id::text || '/%');

-- Private fields can no longer be read straight from the table: only these columns stay
-- readable (reviews and moderation embed display_name). Everything else is served by player_profiles.
revoke select on public.profiles from authenticated;
grant select (id, display_name, avatar_path, locale, role) on public.profiles to authenticated;
grant update (skill_level, play_style, handedness, bio, visibility, show_district)
  on public.profiles to authenticated;

-- ===== follows =====
create table public.user_follows (
  follower_id uuid not null references public.profiles (id) on delete cascade,
  followee_id uuid not null references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (follower_id, followee_id),
  check (follower_id <> followee_id)
);
create index user_follows_followee_idx on public.user_follows (followee_id);
alter table public.user_follows enable row level security;
create policy user_follows_select_own on public.user_follows
  for select to authenticated
  using ((select auth.uid()) in (follower_id, followee_id));
create policy user_follows_insert_own on public.user_follows
  for insert to authenticated
  with check (
    (select auth.uid()) = follower_id
    and not public.is_blocked_between(follower_id, followee_id)
  );
create policy user_follows_delete_own on public.user_follows
  for delete to authenticated using ((select auth.uid()) = follower_id);
revoke all on public.user_follows from anon, authenticated;
grant select, insert, delete on public.user_follows to authenticated;

-- Blocking someone ends any follow between the two users, in both directions.
create or replace function public.drop_follows_on_block()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.user_follows
  where (follower_id = new.blocker_id and followee_id = new.blocked_id)
     or (follower_id = new.blocked_id and followee_id = new.blocker_id);
  return new;
end;
$$;
revoke all on function public.drop_follows_on_block() from public, anon, authenticated;
create trigger user_blocks_drop_follows
  after insert on public.user_blocks
  for each row execute function public.drop_follows_on_block();

-- ===== player_profiles: the privacy-aware read model =====
-- Runs with the owner's rights (so it can read the locked columns) and applies the rules itself:
--   * your own row: everything;
--   * others: hidden if banned, if either side blocked the other, or if visibility = 'members'
--     and the viewer is signed out (anon only ever sees 'public' profiles);
--   * district_code is NULL for others when show_district is false.
create view public.player_profiles with (security_invoker = false) as
select
  p.id,
  p.display_name,
  p.avatar_path,
  p.skill_level,
  p.play_style,
  p.handedness,
  p.bio,
  p.province_code,
  case when p.id = (select auth.uid()) or p.show_district then p.district_code end as district_code,
  p.visibility,
  case when p.id = (select auth.uid()) then p.show_district end as show_district,
  p.id = (select auth.uid()) as is_self,
  (select count(*) from public.user_follows f where f.followee_id = p.id)::int as follower_count,
  (select count(*) from public.user_follows f where f.follower_id = p.id)::int as following_count,
  exists (
    select 1 from public.user_follows f
    where f.follower_id = (select auth.uid()) and f.followee_id = p.id
  ) as is_following
from public.profiles p
where p.id = (select auth.uid())
   or (
     p.banned_at is null
     and (p.visibility = 'public' or (select auth.uid()) is not null)
     and not exists (
       select 1 from public.user_blocks b
       where (b.blocker_id = (select auth.uid()) and b.blocked_id = p.id)
          or (b.blocker_id = p.id and b.blocked_id = (select auth.uid()))
     )
   );
revoke all on public.player_profiles from public, anon, authenticated;
grant select on public.player_profiles to anon, authenticated;

-- ===== avatars bucket: images only, 5 MB. Owner-only write policies already exist. =====
update storage.buckets
set file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
where id = 'avatars';
