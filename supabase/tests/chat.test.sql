begin;
select plan(31);

-- player1 = 1111, player2 = 2222, admin/moderator = 3333, stranger = seed player 5eed...01.
create temp table _t (k text primary key, v text);
grant select, insert, update on _t to authenticated;
create function pg_temp.as_user(u text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true);
$$;
grant execute on function pg_temp.as_user(text) to authenticated;
create function pg_temp.affected(q text) returns int language plpgsql as $$
declare n int; begin execute q; get diagnostics n = row_count; return n; end $$;
grant execute on function pg_temp.affected(text) to authenticated;

-- Isolate from seed data: drop the seeded conversation between the same pair.
delete from public.conversations where id = 'c0c0c0c0-0000-4000-8000-000000000001';

-- ===== conversations =====
set local role authenticated;
select pg_temp.as_user('11111111-1111-4111-8111-111111111111');
insert into _t select 'conv', public.start_conversation('22222222-2222-4222-8222-222222222222')::text;
select is(public.start_conversation('22222222-2222-4222-8222-222222222222')::text, (select v from _t where k = 'conv'), 'start_conversation is get-or-create');
select pg_temp.as_user('22222222-2222-4222-8222-222222222222');
select is(public.start_conversation('11111111-1111-4111-8111-111111111111')::text, (select v from _t where k = 'conv'), 'the other side gets the same conversation');
select throws_ok($$select public.start_conversation('22222222-2222-4222-8222-222222222222')$$, '22023', null, 'cannot chat with yourself');
select throws_ok($$insert into public.messages (conversation_id, sender_id, body, client_id) values (gen_random_uuid(), '22222222-2222-4222-8222-222222222222', 'x', gen_random_uuid())$$, '42501', null, 'clients cannot insert messages directly');

-- ===== sending, order, idempotency =====
select pg_temp.as_user('11111111-1111-4111-8111-111111111111');
select is((select body from public.send_message((select v::uuid from _t where k = 'conv'), '  hello  ', null, 'a0000000-0000-4000-8000-000000000001')), 'hello', 'send_message trims and returns the row');
select public.send_message((select v::uuid from _t where k = 'conv'), 'second', null, 'a0000000-0000-4000-8000-000000000002');
select is((select count(*)::int from public.send_message((select v::uuid from _t where k = 'conv'), 'hello', null, 'a0000000-0000-4000-8000-000000000001')), 1, 'retry with the same client_id returns the existing row');
select is((select count(*)::int from public.messages where conversation_id = (select v::uuid from _t where k = 'conv')), 2, 'the retry did not duplicate the message');
select is((select string_agg(body, ',' order by seq) from public.messages where conversation_id = (select v::uuid from _t where k = 'conv')), 'hello,second', 'seq preserves send order');
select throws_ok($$select public.send_message((select v::uuid from _t where k = 'conv'), '   ', null, gen_random_uuid())$$, '22023', null, 'empty messages are rejected');
select throws_ok($$select public.send_message((select v::uuid from _t where k = 'conv'), repeat('x', 2001), null, gen_random_uuid())$$, '22023', null, 'over-long messages are rejected');

-- ===== read state / unread =====
select pg_temp.as_user('22222222-2222-4222-8222-222222222222');
select is(public.unread_message_total(), 2, 'recipient has 2 unread');
select is((select unread_count from public.list_conversations() limit 1), 2, 'list_conversations reports the unread count');
select is((select count(*)::int from public.notifications where user_id = '22222222-2222-4222-8222-222222222222' and type = 'message' and read_at is null), 1, 'one message notification per conversation');
select public.mark_conversation_read((select v::uuid from _t where k = 'conv'));
select is(public.unread_message_total(), 0, 'unread is 0 after marking read (any device)');
select pg_temp.as_user('11111111-1111-4111-8111-111111111111');
select is((select other_read_seq from public.list_conversations() limit 1) >= (select max(seq) from public.messages), true, 'the sender sees the read receipt');
select is(public.unread_message_total(), 0, 'sending does not create unread for the sender');

-- ===== rate limit =====
reset role;
insert into public.messages (conversation_id, sender_id, body, client_id)
select (select v::uuid from _t where k = 'conv'), '11111111-1111-4111-8111-111111111111', 'bulk', gen_random_uuid() from generate_series(1, 28);
set local role authenticated;
select pg_temp.as_user('11111111-1111-4111-8111-111111111111');
select throws_ok($$select public.send_message((select v::uuid from _t where k = 'conv'), 'too many', null, gen_random_uuid())$$, 'P0429', null, '31st message within a minute is rate limited');
reset role;
delete from public.messages where body = 'bulk';
set local role authenticated;

-- ===== RLS: only members read =====
select pg_temp.as_user('5eed0000-0000-4000-8000-000000000001');
select is((select count(*)::int from public.messages), 0, 'a stranger reads no messages');
select is((select count(*)::int from public.conversations), 0, 'a stranger sees no conversations');
select throws_ok($$select public.send_message((select v::uuid from _t where k = 'conv'), 'hi', null, gen_random_uuid())$$, '42501', null, 'a stranger cannot send into the conversation');
select throws_ok($$select public.mark_conversation_read((select v::uuid from _t where k = 'conv'))$$, '42501', null, 'a stranger cannot mark read');

-- ===== images: private bucket, members only =====
reset role;
insert into storage.objects (bucket_id, name, owner_id)
values ('chat-media', (select v from _t where k = 'conv') || '/photo.jpg', '11111111-1111-4111-8111-111111111111');
set local role authenticated;
select pg_temp.as_user('11111111-1111-4111-8111-111111111111');
select is((select count(*)::int from storage.objects where bucket_id = 'chat-media'), 1, 'a member can see the media object');
reset role;
select is((select b.public from storage.buckets b where b.id = 'chat-media'), false, 'chat-media is private');
set local role authenticated;
select pg_temp.as_user('11111111-1111-4111-8111-111111111111');
select pg_temp.as_user('5eed0000-0000-4000-8000-000000000001');
select is((select count(*)::int from storage.objects where bucket_id = 'chat-media'), 0, 'a stranger cannot see the media object (no signed URL possible)');
select throws_ok($$insert into storage.objects (bucket_id, name, owner_id) values ('chat-media', (select v from _t where k = 'conv') || '/x.jpg', '5eed0000-0000-4000-8000-000000000001')$$, '42501', null, 'a stranger cannot upload into the conversation folder');
select pg_temp.as_user('11111111-1111-4111-8111-111111111111');
select lives_ok($$select public.send_message((select v::uuid from _t where k = 'conv'), '', (select v from _t where k = 'conv') || '/photo.jpg', gen_random_uuid())$$, 'an image-only message with an uploaded object is accepted');
select throws_ok($$select public.send_message((select v::uuid from _t where k = 'conv'), 'x', (select v from _t where k = 'conv') || '/missing.jpg', gen_random_uuid())$$, '22023', null, 'an image path without an uploaded object is rejected');

-- ===== block =====
insert into public.user_blocks (blocker_id, blocked_id) values ('11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222');
select throws_ok($$select public.send_message((select v::uuid from _t where k = 'conv'), 'x', null, gen_random_uuid())$$, 'P0403', 'blocked', 'the blocker cannot send');
select pg_temp.as_user('22222222-2222-4222-8222-222222222222');
select throws_ok($$select public.send_message((select v::uuid from _t where k = 'conv'), 'x', null, gen_random_uuid())$$, 'P0403', 'blocked', 'the blocked user cannot send');

-- ===== report + moderator access =====
select lives_ok($$select public.report_conversation((select v::uuid from _t where k = 'conv'), 'harassment', 'rude')$$, 'a member can report the conversation');
select pg_temp.as_user('33333333-3333-4333-8333-333333333333');
select ok((select count(*) from public.messages) > 0, 'a moderator can read a conversation with an open report');

select * from finish();
rollback;
