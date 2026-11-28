-- R1/M3 Feed (ITA-24): posts (text + up to 4 images), 1-level comments, likes, keyword flagging,
-- keyset-paginated feed (Following / Near me). Reports reuse public.reports (target_type post/comment).

-- ===== helpers (SECURITY DEFINER: profiles.province_code / banned_at are not readable by users) =====
create or replace function public.my_province()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select p.province_code from public.profiles p where p.id = (select auth.uid());
$$;
revoke all on function public.my_province() from public, anon;
grant execute on function public.my_province() to authenticated;

create or replace function public.is_user_banned(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.profiles p where p.id = p_user_id and p.banned_at is not null);
$$;
revoke all on function public.is_user_banned(uuid) from public, anon;
grant execute on function public.is_user_banned(uuid) to authenticated;

-- ===== Vietnamese keyword filter =====
-- content_norm(): lower-case, strip diacritics (precomposed and combining), d-stroke -> d, split on
-- whitespace/punctuation, undo leetspeak inside mixed letter+digit tokens (d1t -> dit), collapse
-- repeated letters (dmmmm -> dm). With p_strict the diacritics are kept (NFC) and leetspeak is not undone.
-- Mirrors packages/core/src/content-filter.ts; a vitest checks that both term lists match.
create or replace function public.content_norm(p_text text, p_strict boolean default false)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  t text := lower(coalesce(p_text, ''));
  tok text;
  toks text[] := '{}';
begin
  if p_strict then
    t := normalize(t, nfc);
  else
    t := regexp_replace(normalize(t, nfd), '[̀-ͯ]', '', 'g');
    t := translate(t,
      'àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ',
      'aaaaaaaaaaaaaaaaaeeeeeeeeeeeiiiiiooooooooooooooooouuuuuuuuuuuyyyyyd');
  end if;
  for tok in
    select x from unnest(regexp_split_to_array(btrim(regexp_replace(t, '[\s[:punct:]]+', ' ', 'g')), ' ')) x
  loop
    if tok = '' then continue; end if;
    if not p_strict and tok ~ '[a-z]' and tok ~ '[0-9]' then
      tok := translate(tok, '013457', 'oieast');
    end if;
    toks := toks || regexp_replace(tok, '(.)\1+', '\1', 'g');
  end loop;
  return array_to_string(toks, ' ');
end;
$$;
revoke all on function public.content_norm(text, boolean) from public, anon, authenticated;

create table public.content_flag_terms (
  term      text primary key,
  strict    boolean not null default false,
  category  text not null check (category in ('profanity', 'spam')),
  term_norm text not null
);
alter table public.content_flag_terms enable row level security;
revoke all on public.content_flag_terms from public, anon, authenticated;

-- strict = true: ambiguous without diacritics (e.g. "lồn" vs "lớn"), matched only when typed with them.
insert into public.content_flag_terms (term, strict, category, term_norm)
select v.term, v.strict, v.category, public.content_norm(v.term, v.strict)
from (values
  ('địt', false, 'profanity'), ('đụ', true, 'profanity'), ('đéo', true, 'profanity'),
  ('đm', false, 'profanity'),
  ('dcm', false, 'profanity'), ('dkm', false, 'profanity'),
  ('vcl', false, 'profanity'), ('vkl', false, 'profanity'), ('clgt', false, 'profanity'),
  ('đĩ', true, 'profanity'), ('cặc', true, 'profanity'), ('lồn', true, 'profanity'),
  ('buồi', true, 'profanity'), ('đụ má', true, 'profanity'), ('địt mẹ', false, 'profanity'),
  ('con chó', true, 'profanity'), ('thằng ngu', false, 'profanity'), ('óc chó', true, 'profanity'),
  ('cá độ', false, 'spam'), ('lô đề', false, 'spam'), ('nhà cái', false, 'spam'),
  ('tín dụng đen', false, 'spam'), ('vay nóng', false, 'spam'),
  ('kiếm tiền online', false, 'spam'), ('việc nhẹ lương cao', false, 'spam'),
  ('hack', false, 'spam'), ('sex', false, 'spam')
) as v (term, strict, category);

-- Returns the matched terms (empty array = clean).
create or replace function public.content_flag_hits(p_text text)
returns text[]
language sql
stable
security definer
set search_path = ''
as $$
  with n as (
    select ' ' || public.content_norm(p_text, false) || ' ' as loose,
           ' ' || public.content_norm(p_text, true) || ' ' as strict
  )
  select coalesce(array_agg(f.term order by f.term), '{}')
  from public.content_flag_terms f, n
  where position(' ' || f.term_norm || ' ' in case when f.strict then n.strict else n.loose end) > 0;
$$;
revoke all on function public.content_flag_hits(text) from public, anon, authenticated;

-- ===== posts =====
create table public.posts (
  id            uuid primary key default gen_random_uuid(),
  author_id     uuid not null references public.profiles (id) on delete cascade,
  body          text not null default '' check (char_length(body) <= 2000),
  images        text[] not null default '{}' check (cardinality(images) <= 4),
  -- Copied from the author's profile at creation; "Near me" = same province. Not user-writable.
  province_code text,
  like_count    integer not null default 0 check (like_count >= 0),
  comment_count integer not null default 0 check (comment_count >= 0),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  check (char_length(btrim(body)) > 0 or cardinality(images) > 0)
);
-- Keyset pagination orders by (created_at, id) descending.
create index posts_created_idx on public.posts (created_at desc, id desc);
create index posts_province_created_idx on public.posts (province_code, created_at desc, id desc);
create index posts_author_created_idx on public.posts (author_id, created_at desc, id desc);

create or replace function public.posts_before_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.province_code := (select p.province_code from public.profiles p where p.id = new.author_id);
    new.like_count := 0;
    new.comment_count := 0;
  else
    new.updated_at := now();
  end if;
  -- Images must live in the author's own folder of the post-images bucket.
  if exists (select 1 from unnest(new.images) i where i not like new.author_id::text || '/%') then
    raise exception 'post image outside the author folder' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function public.posts_before_write() from public, anon, authenticated;
create trigger posts_before_write before insert or update of body, images on public.posts
  for each row execute function public.posts_before_write();

-- Keyword hits do not block posting: they open an auto-generated report for moderators.
create or replace function public.flag_content_on_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  hits text[] := public.content_flag_hits(new.body);
  is_spam boolean;
begin
  if cardinality(hits) = 0 then return null; end if;
  if exists (
    select 1 from public.reports r
    where r.reporter_id is null and r.target_type = tg_argv[0] and r.target_id = new.id and r.status = 'open'
  ) then
    return null;
  end if;
  select bool_and(f.category = 'spam') into is_spam
  from public.content_flag_terms f where f.term = any (hits);
  insert into public.reports (reporter_id, target_type, target_id, target_user_id, reason, details)
  values (null, tg_argv[0], new.id, new.author_id,
          case when is_spam then 'spam' else 'inappropriate' end,
          left('auto-flag: ' || array_to_string(hits, ', ') || ' | ' || new.body, 1000));
  return null;
end;
$$;
revoke all on function public.flag_content_on_write() from public, anon, authenticated;
create trigger posts_flag after insert or update of body on public.posts
  for each row execute function public.flag_content_on_write('post');

alter table public.posts enable row level security;
create policy posts_select on public.posts
  for select to authenticated
  using (
    author_id = (select auth.uid())
    or public.is_moderator()
    or (
      not exists (select 1 from public.moderated_content m where m.target_type = 'post' and m.target_id = posts.id)
      and not public.is_blocked_between(author_id, (select auth.uid()))
      and not public.is_user_banned(author_id)
    )
  );
create policy posts_insert_own on public.posts
  for insert to authenticated with check ((select auth.uid()) = author_id);
create policy posts_update_own on public.posts
  for update to authenticated
  using ((select auth.uid()) = author_id) with check ((select auth.uid()) = author_id);
create policy posts_delete_own on public.posts
  for delete to authenticated using ((select auth.uid()) = author_id);
revoke all on public.posts from anon, authenticated;
grant select on public.posts to authenticated;
grant insert (author_id, body, images) on public.posts to authenticated;
grant update (body, images) on public.posts to authenticated;
grant delete on public.posts to authenticated;

-- ===== likes =====
create table public.post_likes (
  post_id    uuid not null references public.posts (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
create index post_likes_user_idx on public.post_likes (user_id);

-- like_count is maintained by the database: the single UPDATE is atomic, so concurrent likes add up.
create or replace function public.post_likes_count_sync()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  author uuid;
begin
  if tg_op = 'INSERT' then
    update public.posts set like_count = like_count + 1 where id = new.post_id returning author_id into author;
    perform public.create_notification(author, 'like', new.user_id, jsonb_build_object('post_id', new.post_id));
  else
    update public.posts set like_count = greatest(like_count - 1, 0) where id = old.post_id;
  end if;
  return null;
end;
$$;
revoke all on function public.post_likes_count_sync() from public, anon, authenticated;
create trigger post_likes_count_sync after insert or delete on public.post_likes
  for each row execute function public.post_likes_count_sync();

alter table public.post_likes enable row level security;
create policy post_likes_select_own on public.post_likes
  for select to authenticated using ((select auth.uid()) = user_id);
-- The post subquery runs under the posts RLS policy: you cannot like what you cannot see.
create policy post_likes_insert_own on public.post_likes
  for insert to authenticated
  with check ((select auth.uid()) = user_id and exists (select 1 from public.posts p where p.id = post_id));
create policy post_likes_delete_own on public.post_likes
  for delete to authenticated using ((select auth.uid()) = user_id);
revoke all on public.post_likes from anon, authenticated;
grant select, delete on public.post_likes to authenticated;
grant insert (post_id, user_id) on public.post_likes to authenticated;

-- Idempotent like/unlike; returns the post's like count afterwards.
create or replace function public.set_post_like(p_post_id uuid, p_liked boolean)
returns integer
language plpgsql
set search_path = ''
as $$
begin
  if p_liked then
    insert into public.post_likes (post_id, user_id) values (p_post_id, (select auth.uid()))
    on conflict do nothing;
  else
    delete from public.post_likes where post_id = p_post_id and user_id = (select auth.uid());
  end if;
  return (select p.like_count from public.posts p where p.id = p_post_id);
end;
$$;
revoke all on function public.set_post_like(uuid, boolean) from public, anon;
grant execute on function public.set_post_like(uuid, boolean) to authenticated;

-- ===== comments (one level of replies) =====
create table public.post_comments (
  id         uuid primary key default gen_random_uuid(),
  post_id    uuid not null references public.posts (id) on delete cascade,
  author_id  uuid not null references public.profiles (id) on delete cascade,
  parent_id  uuid references public.post_comments (id) on delete cascade,
  body       text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index post_comments_post_created_idx on public.post_comments (post_id, created_at, id);
create index post_comments_parent_idx on public.post_comments (parent_id) where parent_id is not null;

create or replace function public.post_comments_before_insert()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  parent public.post_comments;
begin
  if new.parent_id is not null then
    select * into parent from public.post_comments where id = new.parent_id;
    if not found or parent.post_id <> new.post_id then
      raise exception 'parent comment not found on this post' using errcode = '23514';
    end if;
    if parent.parent_id is not null then
      raise exception 'replies are limited to one level' using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;
create trigger post_comments_before_insert before insert on public.post_comments
  for each row execute function public.post_comments_before_insert();

create or replace function public.post_comments_after_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  post_author uuid;
  parent_author uuid;
begin
  if tg_op = 'INSERT' then
    update public.posts set comment_count = comment_count + 1 where id = new.post_id
      returning author_id into post_author;
    perform public.create_notification(post_author, 'comment', new.author_id,
      jsonb_build_object('post_id', new.post_id, 'comment_id', new.id));
    if new.parent_id is not null then
      select c.author_id into parent_author from public.post_comments c where c.id = new.parent_id;
      if parent_author is distinct from post_author then
        perform public.create_notification(parent_author, 'comment', new.author_id,
          jsonb_build_object('post_id', new.post_id, 'comment_id', new.id));
      end if;
    end if;
  else
    update public.posts set comment_count = greatest(comment_count - 1, 0) where id = old.post_id;
  end if;
  return null;
end;
$$;
revoke all on function public.post_comments_after_write() from public, anon, authenticated;
create trigger post_comments_after_write after insert or delete on public.post_comments
  for each row execute function public.post_comments_after_write();
create trigger post_comments_flag after insert on public.post_comments
  for each row execute function public.flag_content_on_write('comment');

alter table public.post_comments enable row level security;
create policy post_comments_select on public.post_comments
  for select to authenticated
  using (
    exists (select 1 from public.posts p where p.id = post_id)
    and (
      author_id = (select auth.uid())
      or public.is_moderator()
      or (
        not exists (
          select 1 from public.moderated_content m where m.target_type = 'comment' and m.target_id = post_comments.id
        )
        and not public.is_blocked_between(author_id, (select auth.uid()))
        and not public.is_user_banned(author_id)
      )
    )
  );
create policy post_comments_insert_own on public.post_comments
  for insert to authenticated
  with check ((select auth.uid()) = author_id and exists (select 1 from public.posts p where p.id = post_id));
-- Authors delete their own comments; a post's author may also clear comments under their post.
create policy post_comments_delete on public.post_comments
  for delete to authenticated
  using (
    (select auth.uid()) = author_id
    or exists (select 1 from public.posts p where p.id = post_id and p.author_id = (select auth.uid()))
  );
revoke all on public.post_comments from anon, authenticated;
grant select, delete on public.post_comments to authenticated;
grant insert (post_id, author_id, parent_id, body) on public.post_comments to authenticated;

-- ===== feed =====
-- Keyset pagination over (created_at desc, id desc): a page boundary is the last row's pair, so posts
-- inserted or deleted meanwhile never shift or duplicate rows. Runs as the caller, so the RLS policies
-- above (blocked users, hidden/removed content, banned authors) apply to every row.
--   p_tab 'following': own posts + posts of people you follow;  'near': posts from your province.
create or replace function public.feed_posts(
  p_tab text,
  p_before_at timestamptz default null,
  p_before_id uuid default null,
  p_limit integer default 20
) returns table (
  id uuid, author_id uuid, author_name text, author_avatar text, body text, images text[],
  province_code text, like_count integer, comment_count integer, liked_by_me boolean,
  created_at timestamptz, updated_at timestamptz
)
language plpgsql
stable
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  lim integer := least(greatest(coalesce(p_limit, 20), 1), 50);
  province text := public.my_province();
begin
  if p_tab not in ('following', 'near') then
    raise exception 'unknown feed tab %', p_tab using errcode = '22023';
  end if;
  return query
  select p.id, p.author_id, pr.display_name, pr.avatar_path, p.body, p.images, p.province_code,
         p.like_count, p.comment_count,
         exists (select 1 from public.post_likes l where l.post_id = p.id and l.user_id = me),
         p.created_at, p.updated_at
  from public.posts p
  join public.profiles pr on pr.id = p.author_id
  where (
      (p_tab = 'following' and (
        p.author_id = me
        or p.author_id in (select f.followee_id from public.user_follows f where f.follower_id = me)))
      or (p_tab = 'near' and province is not null and p.province_code = province)
    )
    and (p_before_at is null or (p.created_at, p.id) < (p_before_at, p_before_id))
  order by p.created_at desc, p.id desc
  limit lim;
end;
$$;
revoke all on function public.feed_posts(text, timestamptz, uuid, integer) from public, anon;
grant execute on function public.feed_posts(text, timestamptz, uuid, integer) to authenticated;

-- ===== post images: public read, upload only into "<user id>/..." =====
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('post-images', 'post-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
create policy post_images_insert_own on storage.objects
  for insert to authenticated
  with check (bucket_id = 'post-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy post_images_update_own on storage.objects
  for update to authenticated
  using (bucket_id = 'post-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy post_images_delete_own on storage.objects
  for delete to authenticated
  using (bucket_id = 'post-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
