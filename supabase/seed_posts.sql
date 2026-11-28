-- Feed seed (ITA-24): 30 extra players, 1,000 posts over the last 30 days, follows for player1,
-- and the post/comment the seeded moderation reports (seed.sql) point at.
-- Players 5eed...01-30: odd = Hà Nội (01), even = TP.HCM (79). Password for all: Password123!

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change, email_change_token_current,
  phone_change, phone_change_token, reauthentication_token
)
select
  ('5eed0000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid,
  '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
  'seed' || n || '@test.local', crypt('Password123!', gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}',
  jsonb_build_object('display_name', 'Seed Player ' || n, 'locale', 'vi'), now(), now(),
  '', '', '', '', '', '', '', ''
from generate_series(1, 30) n
on conflict (id) do nothing;

update public.profiles p set
  skill_level = 1 + (n % 7),
  province_code = case when n % 2 = 1 then '01' else '79' end,
  district_code = case when n % 2 = 1 then '005' else '760' end
from (select id, (right(id::text, 12))::int as n from public.profiles where id::text like '5eed0000-%') s
where p.id = s.id;

-- player1 follows seed players 1..10 (odd ones are in the same province, even ones are not).
insert into public.user_follows (follower_id, followee_id)
select '11111111-1111-4111-8111-111111111111', ('5eed0000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid
from generate_series(1, 10) n
on conflict do nothing;

-- Posts the seeded reports refer to (and a comment on one of them).
insert into public.posts (id, author_id, body, created_at) values
  ('bbbbbbbb-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111',
   'Shop cầu lông giá rẻ, inbox mình nhé!', now() - interval '3 hours'),
  ('bbbbbbbb-0000-4000-8000-000000000003', '22222222-2222-4222-8222-222222222222',
   'Ai ở Quận 1 đánh cầu cuối tuần này không?', now() - interval '4 hours')
on conflict (id) do nothing;
insert into public.post_comments (id, post_id, author_id, body, created_at) values
  ('bbbbbbbb-0000-4000-8000-000000000002', 'bbbbbbbb-0000-4000-8000-000000000003',
   '11111111-1111-4111-8111-111111111111', 'Mình tham gia được không?', now() - interval '3 hours')
on conflict (id) do nothing;

-- 1,000 posts spread over 30 days, authored by the seed players, player1 and player2.
with authors as (
  select array_agg(id order by id) as ids
  from public.profiles
  where id::text like '5eed0000-%' or id in ('11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222')
),
bodies as (
  select array[
    'Sáng nay đánh đôi rất vui, ai muốn giao lưu cuối tuần thì nhắn mình nhé!',
    'Vừa đổi vợt mới, cảm giác đập cầu khác hẳn. Có ai dùng Yonex Astrox chưa?',
    'Tìm người đánh cầu tối thứ 3, trình trung bình, sân gần trung tâm.',
    'Review sân mới mở: sàn gỗ, đèn sáng, giá hợp lý. Recommend!',
    'Tập smash mãi chưa lên được, ai có mẹo chia sẻ giúp mình với.',
    'Cuối tuần có kèo giao lưu CLB, còn 2 slot, ai tham gia?',
    'Hôm nay thua 21-19 set quyết định, tiếc quá. Mai gỡ lại!',
    'Cầu lông là cuộc sống. Ai cùng tần số thì kết bạn nha.'
  ] as b
)
insert into public.posts (author_id, body, created_at)
select
  authors.ids[1 + (g % cardinality(authors.ids))],
  bodies.b[1 + (g % cardinality(bodies.b))] || ' #' || g,
  now() - (g * interval '43 minutes') - (g % 7) * interval '1 minute'
from generate_series(1, 1000) g, authors, bodies;

-- A few comments and likes from seed players on recent posts (notifications included).
insert into public.post_comments (post_id, author_id, body, created_at)
select p.id, ('5eed0000-0000-4000-8000-' || lpad(((row_number() over (order by p.created_at desc) % 30) + 1)::text, 12, '0'))::uuid,
       'Hay quá, mình cũng muốn tham gia!', p.created_at + interval '5 minutes'
from (select * from public.posts where author_id = '11111111-1111-4111-8111-111111111111' order by created_at desc limit 5) p
where true;
insert into public.post_likes (post_id, user_id)
select p.id, ('5eed0000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid
from (select * from public.posts order by created_at desc limit 20) p, generate_series(1, 3) n
on conflict do nothing;
