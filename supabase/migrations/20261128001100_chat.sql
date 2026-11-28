-- R1/M5 Chat 1-1 (ITA-28): conversations, text + image messages, read state, unread counts, block, report, rate limit.
-- Clients never INSERT messages directly: send_message() checks membership, blocks, bans, rate limit and the image path,
-- and is idempotent on (sender, client_id) so the offline outbox can retry safely.

-- ===== conversations (one per pair; user_a < user_b) =====
create table public.conversations (
  id              uuid primary key default gen_random_uuid(),
  user_a          uuid not null references public.profiles (id) on delete cascade,
  user_b          uuid not null references public.profiles (id) on delete cascade,
  a_read_seq      bigint not null default 0,
  b_read_seq      bigint not null default 0,
  last_message_at timestamptz,
  created_at      timestamptz not null default now(),
  check (user_a < user_b),
  unique (user_a, user_b)
);
create index conversations_user_b_idx on public.conversations (user_b);

create table public.messages (
  id              uuid primary key default gen_random_uuid(),
  seq             bigint generated always as identity,
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id       uuid not null references public.profiles (id) on delete cascade,
  body            text not null default '' check (char_length(body) <= 2000),
  image_path      text,
  client_id       uuid not null,
  created_at      timestamptz not null default now(),
  check (char_length(btrim(body)) > 0 or image_path is not null),
  unique (sender_id, client_id)
);
create index messages_conversation_seq_idx on public.messages (conversation_id, seq desc);
create index messages_sender_created_idx on public.messages (sender_id, created_at desc);

-- Members read; a moderator may read a conversation that has an open report against it.
create or replace function public.can_read_conversation(p_conversation uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.conversations c
    where c.id = p_conversation
      and ((select auth.uid()) in (c.user_a, c.user_b)
           or (public.is_moderator() and exists (
                 select 1 from public.reports r
                 where r.target_type = 'conversation' and r.target_id = c.id and r.status = 'open')))
  );
$$;
create or replace function public.is_conversation_member(p_conversation uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.conversations c
    where c.id = p_conversation and (select auth.uid()) in (c.user_a, c.user_b));
$$;
revoke all on function public.can_read_conversation(uuid), public.is_conversation_member(uuid) from public, anon;
grant execute on function public.can_read_conversation(uuid), public.is_conversation_member(uuid) to authenticated;

alter table public.conversations enable row level security;
create policy conversations_select on public.conversations for select to authenticated
  using (public.can_read_conversation(id));
revoke all on public.conversations from anon, authenticated;
grant select on public.conversations to authenticated;

alter table public.messages enable row level security;
create policy messages_select on public.messages for select to authenticated
  using (public.can_read_conversation(conversation_id)
         and not exists (select 1 from public.moderated_content m
                         where m.target_type = 'message' and m.target_id = messages.id));
revoke all on public.messages from anon, authenticated;
grant select on public.messages to authenticated;

-- ===== reports may target a conversation =====
alter table public.reports drop constraint reports_target_type_check;
alter table public.reports add constraint reports_target_type_check
  check (target_type in ('user', 'post', 'comment', 'message', 'conversation'));

-- ===== RPCs =====
-- Get-or-create the conversation with another player. Fails when either side blocked the other
-- (an existing conversation is still returned so history stays reachable).
create or replace function public.start_conversation(p_other uuid)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.assert_active_user();
  a uuid := least(me, p_other);
  b uuid := greatest(me, p_other);
  cid uuid;
begin
  if p_other is null or p_other = me then raise exception 'invalid recipient' using errcode = '22023'; end if;
  select id into cid from public.conversations where user_a = a and user_b = b;
  if cid is not null then return cid; end if;
  if not exists (select 1 from public.profiles where id = p_other) then
    raise exception 'recipient not found' using errcode = 'P0002';
  end if;
  if public.is_blocked_between(me, p_other) or public.is_user_banned(p_other) then
    raise exception 'blocked' using errcode = 'P0403';
  end if;
  insert into public.conversations (user_a, user_b) values (a, b)
    on conflict (user_a, user_b) do nothing returning id into cid;
  if cid is null then select id into cid from public.conversations where user_a = a and user_b = b; end if;
  return cid;
end;
$$;
revoke all on function public.start_conversation(uuid) from public, anon;
grant execute on function public.start_conversation(uuid) to authenticated;

create or replace function public.send_message(
  p_conversation uuid, p_body text, p_image_path text, p_client_id uuid
) returns public.messages
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.assert_active_user();
  conv public.conversations;
  other uuid;
  body text := btrim(coalesce(p_body, ''));
  msg public.messages;
begin
  if p_client_id is null then raise exception 'client id required' using errcode = '22023'; end if;
  -- The conversation row lock serialises senders, so seq order == commit order within a conversation.
  select * into conv from public.conversations where id = p_conversation for update;
  if not found or me not in (conv.user_a, conv.user_b) then
    raise exception 'not a member' using errcode = '42501';
  end if;
  -- Idempotent retry from the offline outbox.
  select * into msg from public.messages where sender_id = me and client_id = p_client_id;
  if found then return msg; end if;

  other := case when conv.user_a = me then conv.user_b else conv.user_a end;
  if public.is_blocked_between(me, other) or public.is_user_banned(other) then
    raise exception 'blocked' using errcode = 'P0403';
  end if;
  if char_length(body) > 2000 then raise exception 'message too long' using errcode = '22023'; end if;
  if body = '' and p_image_path is null then raise exception 'empty message' using errcode = '22023'; end if;
  if p_image_path is not null then
    if (storage.foldername(p_image_path))[1] is distinct from p_conversation::text
       or not exists (select 1 from storage.objects o
                      where o.bucket_id = 'chat-media' and o.name = p_image_path and o.owner_id = me::text) then
      raise exception 'invalid image' using errcode = '22023';
    end if;
  end if;
  -- Rate limit: 30 messages per rolling minute.
  if (select count(*) from public.messages m
      where m.sender_id = me and m.created_at > now() - interval '1 minute') >= 30 then
    raise exception 'rate limit (30 messages per minute)' using errcode = 'P0429';
  end if;

  insert into public.messages (conversation_id, sender_id, body, image_path, client_id)
  values (p_conversation, me, body, p_image_path, p_client_id) returning * into msg;

  update public.conversations
    set last_message_at = msg.created_at,
        a_read_seq = case when user_a = me then msg.seq else a_read_seq end,
        b_read_seq = case when user_b = me then msg.seq else b_read_seq end
    where id = p_conversation;

  -- One unread "message" notification per conversation until the recipient opens it.
  if not exists (select 1 from public.notifications n
                 where n.user_id = other and n.type = 'message' and n.read_at is null
                   and n.data->>'conversation_id' = p_conversation::text) then
    perform public.create_notification(other, 'message', me, jsonb_build_object('conversation_id', p_conversation));
  end if;
  return msg;
end;
$$;
revoke all on function public.send_message(uuid, text, text, uuid) from public, anon;
grant execute on function public.send_message(uuid, text, text, uuid) to authenticated;

-- Marks everything currently in the conversation as read by the caller (never moves backwards).
create or replace function public.mark_conversation_read(p_conversation uuid)
returns bigint
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  top bigint;
begin
  if not public.is_conversation_member(p_conversation) then
    raise exception 'not a member' using errcode = '42501';
  end if;
  select coalesce(max(seq), 0) into top from public.messages where conversation_id = p_conversation;
  update public.conversations
    set a_read_seq = case when user_a = me then greatest(a_read_seq, top) else a_read_seq end,
        b_read_seq = case when user_b = me then greatest(b_read_seq, top) else b_read_seq end
    where id = p_conversation;
  update public.notifications set read_at = now()
    where user_id = me and type = 'message' and read_at is null and data->>'conversation_id' = p_conversation::text;
  return top;
end;
$$;
revoke all on function public.mark_conversation_read(uuid) from public, anon;
grant execute on function public.mark_conversation_read(uuid) to authenticated;

create or replace function public.list_conversations()
returns table (
  id uuid, other_id uuid, other_name text, other_avatar text,
  last_body text, last_has_image boolean, last_sender uuid, last_at timestamptz,
  unread_count integer, blocked boolean, other_read_seq bigint
)
language sql stable security definer set search_path = ''
as $$
  select c.id, o.id, o.display_name, o.avatar_path,
         lm.body, lm.image_path is not null, lm.sender_id, coalesce(lm.created_at, c.created_at),
         (select count(*)::int from public.messages m
           where m.conversation_id = c.id and m.sender_id <> me.uid
             and m.seq > case when c.user_a = me.uid then c.a_read_seq else c.b_read_seq end
             and not exists (select 1 from public.moderated_content mc where mc.target_type = 'message' and mc.target_id = m.id)),
         public.is_blocked_between(me.uid, o.id),
         case when c.user_a = me.uid then c.b_read_seq else c.a_read_seq end
  from (select (select auth.uid()) as uid) me
  join public.conversations c on me.uid in (c.user_a, c.user_b)
  join public.profiles o on o.id = case when c.user_a = me.uid then c.user_b else c.user_a end
  left join lateral (
    select m.body, m.image_path, m.sender_id, m.created_at from public.messages m
    where m.conversation_id = c.id
      and not exists (select 1 from public.moderated_content mc where mc.target_type = 'message' and mc.target_id = m.id)
    order by m.seq desc limit 1) lm on true
  order by coalesce(lm.created_at, c.created_at) desc;
$$;
revoke all on function public.list_conversations() from public, anon;
grant execute on function public.list_conversations() to authenticated;

create or replace function public.unread_message_total()
returns integer
language sql stable security definer set search_path = ''
as $$
  select coalesce(sum(case when c.user_a = (select auth.uid()) then
      (select count(*) from public.messages m where m.conversation_id = c.id and m.sender_id <> c.user_a and m.seq > c.a_read_seq)
    else
      (select count(*) from public.messages m where m.conversation_id = c.id and m.sender_id <> c.user_b and m.seq > c.b_read_seq)
    end), 0)::int
  from public.conversations c
  where (select auth.uid()) in (c.user_a, c.user_b);
$$;
revoke all on function public.unread_message_total() from public, anon;
grant execute on function public.unread_message_total() to authenticated;

create or replace function public.report_conversation(p_conversation uuid, p_reason text, p_details text default null)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.assert_active_user();
  conv public.conversations;
  rid uuid;
begin
  select * into conv from public.conversations where id = p_conversation;
  if not found or me not in (conv.user_a, conv.user_b) then
    raise exception 'not a member' using errcode = '42501';
  end if;
  if p_reason not in ('spam', 'harassment', 'inappropriate', 'other') then
    raise exception 'invalid reason' using errcode = '22023';
  end if;
  insert into public.reports (reporter_id, target_type, target_id, target_user_id, reason, details)
  values (me, 'conversation', p_conversation,
          case when conv.user_a = me then conv.user_b else conv.user_a end, p_reason, left(p_details, 1000))
  returning id into rid;
  return rid;
end;
$$;
revoke all on function public.report_conversation(uuid, text, text) from public, anon;
grant execute on function public.report_conversation(uuid, text, text) to authenticated;

-- ===== chat-media: private bucket, "<conversation id>/<file>", members only =====
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('chat-media', 'chat-media', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create or replace function public.chat_media_conversation(p_name text)
returns uuid
language sql immutable set search_path = ''
as $$
  select case when (storage.foldername(p_name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
              then ((storage.foldername(p_name))[1])::uuid end;
$$;
grant execute on function public.chat_media_conversation(text) to authenticated;

create policy chat_media_select on storage.objects for select to authenticated
  using (bucket_id = 'chat-media' and public.can_read_conversation(public.chat_media_conversation(name)));
create policy chat_media_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'chat-media'
              and public.is_conversation_member(public.chat_media_conversation(name))
              and not exists (select 1 from public.conversations c
                              where c.id = public.chat_media_conversation(name)
                                and public.is_blocked_between(c.user_a, c.user_b)));
create policy chat_media_delete_own on storage.objects for delete to authenticated
  using (bucket_id = 'chat-media' and owner_id = (select auth.uid())::text);

-- ===== realtime =====
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.conversations;

-- ===== retention =====
-- Messages are kept 365 days, except in conversations with an open report. Storage objects cannot be deleted
-- from SQL, so their paths are queued for a service-role job (see docs/chat.md).
create table public.chat_media_purge_queue (
  path text primary key,
  queued_at timestamptz not null default now()
);
alter table public.chat_media_purge_queue enable row level security;
revoke all on public.chat_media_purge_queue from anon, authenticated;

create or replace function public.purge_old_messages(p_days integer default 365)
returns integer
language plpgsql security definer set search_path = ''
as $$
declare n integer;
begin
  insert into public.chat_media_purge_queue (path)
    select m.image_path from public.messages m
    where m.created_at < now() - make_interval(days => p_days) and m.image_path is not null
      and not exists (select 1 from public.reports r where r.target_type = 'conversation'
                      and r.target_id = m.conversation_id and r.status = 'open')
    on conflict do nothing;
  delete from public.messages m
    where m.created_at < now() - make_interval(days => p_days)
      and not exists (select 1 from public.reports r where r.target_type = 'conversation'
                      and r.target_id = m.conversation_id and r.status = 'open');
  get diagnostics n = row_count;
  return n;
end;
$$;
revoke all on function public.purge_old_messages(integer) from public, anon, authenticated;
grant execute on function public.purge_old_messages(integer) to service_role;

do $$
begin
  create extension if not exists pg_cron;
  perform cron.schedule('purge-old-messages', '17 3 * * *', 'select public.purge_old_messages()');
exception when others then
  raise notice 'pg_cron unavailable (%); schedule public.purge_old_messages() externally', sqlerrm;
end $$;
