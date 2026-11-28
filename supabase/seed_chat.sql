-- Chat seed (ITA-28): a conversation between the test accounts player1 (1111...) and player2 (2222...)
-- with a few text messages; player1 has read them, player2 has not replied yet.
insert into public.conversations (id, user_a, user_b, last_message_at, a_read_seq, b_read_seq)
values ('c0c0c0c0-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111',
        '22222222-2222-4222-8222-222222222222', now(), 0, 0)
on conflict do nothing;

insert into public.messages (conversation_id, sender_id, body, client_id, created_at)
select 'c0c0c0c0-0000-4000-8000-000000000001', '22222222-2222-4222-8222-222222222222', b, gen_random_uuid(), now() - make_interval(mins => n)
from (values (1, 'Chào bạn, cuối tuần này đánh cầu không?'), (2, 'Sân Cầu Giấy lúc 18h nhé!')) as v(n, b)
where not exists (select 1 from public.messages where conversation_id = 'c0c0c0c0-0000-4000-8000-000000000001');

update public.conversations c
  set b_read_seq = (select coalesce(max(m.seq), 0) from public.messages m where m.conversation_id = c.id)
  where c.id = 'c0c0c0c0-0000-4000-8000-000000000001';
