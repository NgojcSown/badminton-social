-- R1 consolidation seed (ITA-31). Runs last (see config.jsonc seed.sql_paths): adds the remaining test accounts,
-- player names, more clubs/sessions, court reviews, invites in every state, chats, notifications, a blocked pair and
-- extra moderation reports on top of the per-feature seeds. Password for every account: Password123!
-- Fixed ids: player3 4444..., player4 5555..., player5 6666..., owner 7777... (R3 court owner, a plain user for now).
-- Image files for the seeded posts/chat/review rows are uploaded by scripts/seed-media.mjs (part of `pnpm db:reset`).

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change, email_change_token_current,
  phone_change, phone_change_token, reauthentication_token
)
select v.id::uuid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
  v.email, crypt('Password123!', gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}', jsonb_build_object('display_name', v.name, 'locale', v.loc), now(), now(),
  '', '', '', '', '', '', '', ''
from (values
  ('44444444-4444-4444-8444-444444444444', 'player3@test.local', 'Player Three', 'vi'),
  ('55555555-5555-4555-8555-555555555555', 'player4@test.local', 'Player Four', 'en'),
  ('66666666-6666-4666-8666-666666666666', 'player5@test.local', 'Player Five', 'vi'),
  ('77777777-7777-4777-8777-777777777777', 'owner@test.local', 'Court Owner', 'vi')
) v (id, email, name, loc)
on conflict (id) do nothing;

insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
select u.id, u.id, u.id::text, 'email',
       jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true, 'phone_verified', false),
       now(), now(), now()
from auth.users u
where u.email like '%@test.local'
on conflict do nothing;

-- Profiles of the new accounts (levels 2..7 are covered across everybody).
update public.profiles p set skill_level = v.lvl, play_style = v.style, handedness = v.hand, bio = v.bio,
  province_code = v.prov, district_code = v.dist
from (values
  ('44444444-4444-4444-8444-444444444444'::uuid, 5, 'doubles', 'right', 'Hồ Tây regular, fast flat game.', '01', '003'),
  ('55555555-5555-4555-8555-555555555555'::uuid, 2, 'singles', 'right', 'Just started, looking for patient partners.', '79', '778'),
  ('66666666-6666-4666-8666-666666666666'::uuid, 7, 'mixed', 'left', 'Ex-university team player.', '79', '769'),
  ('77777777-7777-4777-8777-777777777777'::uuid, 4, 'doubles', 'right', 'Runs a court in Hà Nội (R3 court-owner account).', '01', '006')
) v (id, lvl, style, hand, bio, prov, dist)
where p.id = v.id;

-- Real-looking names and bios for the 30 seed players (seed1@test.local ... seed30@test.local).
update public.profiles p set
  display_name = (array['Nguyễn Minh Anh','Trần Quốc Bảo','Lê Thu Hà','Phạm Đức Anh','Hoàng Mai Linh','Vũ Tuấn Kiệt','Đặng Ngọc Lan',
    'Bùi Gia Huy','Đỗ Phương Thảo','Ngô Thanh Tùng','Dương Khánh Vy','Lý Hoàng Nam','Phan Bảo Ngọc','Võ Anh Khoa','Trương Mỹ Linh',
    'Đinh Văn Long','Mai Thùy Dương','Hồ Quang Huy','Tạ Hải Yến','Lâm Chí Công','Châu Bích Ngọc','Cao Thế Vinh','Lương Hà My',
    'Kiều Minh Quân','Thái Lan Anh','Tô Đức Thịnh','Quách Hồng Nhung','Huỳnh Gia Bảo','Âu Thanh Hằng','Diệp Trọng Nghĩa'])[right(p.id::text, 12)::int],
  handedness = (array['right','right','left','right'])[1 + right(p.id::text, 12)::int % 4],
  bio = (array['Đánh đôi cuối tuần, thích không khí vui vẻ.','Chơi đơn, đang luyện cầu lưới.','Tìm bạn tập tối thứ 3 và thứ 5.',
    'Thích giao lưu CLB, mọi trình độ đều được.','Weekend warrior, always up for doubles.'])[1 + right(p.id::text, 12)::int % 5],
  visibility = case when right(p.id::text, 12)::int % 10 = 0 then 'members' else 'public' end
where p.id::text like '5eed0000-%';

-- Home points and weekly availability for the new accounts (same snapping/shape as seed_partners.sql).
insert into public.partner_locations (user_id, home_point)
select p.id,
  extensions.st_point(round((case when p.province_code = '01' then 105.80 else 106.70 end
                             + ((abs(hashtext(p.id::text)) % 1600) - 800) / 10000.0)::numeric, 2)::float8,
                      round((case when p.province_code = '01' then 21.03 else 10.78 end
                             + ((abs(hashtext(p.id::text || 'y')) % 1600) - 800) / 10000.0)::numeric, 2)::float8)::extensions.geography
from public.profiles p
where p.id in ('44444444-4444-4444-8444-444444444444', '55555555-5555-4555-8555-555555555555',
               '66666666-6666-4666-8666-666666666666', '77777777-7777-4777-8777-777777777777')
on conflict (user_id) do nothing;
insert into public.availability_slots (user_id, weekday, start_time, end_time)
select u, d.weekday, d.s, d.s + interval '2 hours'
from unnest(array['44444444-4444-4444-8444-444444444444', '55555555-5555-4555-8555-555555555555',
                  '66666666-6666-4666-8666-666666666666', '77777777-7777-4777-8777-777777777777']::uuid[]) u
cross join (values (2::smallint, time '18:00'), (4::smallint, time '18:00'), (6::smallint, time '07:00')) d (weekday, s)
on conflict do nothing;

-- ===== clubs: 3 per city (the two from seed_clubs.sql + four more) =====
insert into public.clubs (id, name, description, province_code, district_code, join_policy, created_by) values
  ('c1ab0000-0000-4000-8000-000000000003', 'Hồ Tây Rally', 'Sáng chủ nhật quanh Hồ Tây, mọi trình độ.', '01', '003', 'public', '44444444-4444-4444-8444-444444444444'),
  ('c1ab0000-0000-4000-8000-000000000004', 'Thanh Xuân Doubles', 'Đánh đôi nghiêm túc, trình 4-6, duyệt thành viên.', '01', '009', 'approval', '5eed0000-0000-4000-8000-000000000003'),
  ('c1ab0000-0000-4000-8000-000000000005', 'Quận 7 Feather', 'Friendly games after work in District 7.', '79', '778', 'public', '55555555-5555-4555-8555-555555555555'),
  ('c1ab0000-0000-4000-8000-000000000006', 'Thủ Đức Smashers', 'Competitive club, approval needed.', '79', '769', 'approval', '66666666-6666-4666-8666-666666666666')
on conflict do nothing;
insert into public.club_members (club_id, user_id, role, status) values
  ('c1ab0000-0000-4000-8000-000000000003', '44444444-4444-4444-8444-444444444444', 'owner', 'active'),
  ('c1ab0000-0000-4000-8000-000000000004', '5eed0000-0000-4000-8000-000000000003', 'owner', 'active'),
  ('c1ab0000-0000-4000-8000-000000000005', '55555555-5555-4555-8555-555555555555', 'owner', 'active'),
  ('c1ab0000-0000-4000-8000-000000000006', '66666666-6666-4666-8666-666666666666', 'owner', 'active')
on conflict do nothing;
-- Roster: ~6 active members per club (+ 1 admin, + 1 pending on approval clubs). player1 is also in Hồ Tây Rally.
insert into public.club_members (club_id, user_id, role, status)
select c.id, m.id,
  case when m.n = 1 then 'admin' else 'member' end,
  case when c.join_policy = 'approval' and m.n = 7 then 'pending' else 'active' end
from public.clubs c
join lateral (
  select id, row_number() over (order by id) as n from public.profiles
  where id::text like '5eed0000-%' and province_code = c.province_code
    and id not in (select user_id from public.club_members where club_id = c.id)
  order by (hashtext(id::text || c.id::text)) limit 7
) m on true
where c.id in ('c1ab0000-0000-4000-8000-000000000003', 'c1ab0000-0000-4000-8000-000000000004',
               'c1ab0000-0000-4000-8000-000000000005', 'c1ab0000-0000-4000-8000-000000000006')
on conflict do nothing;
insert into public.club_members (club_id, user_id) values
  ('c1ab0000-0000-4000-8000-000000000003', '11111111-1111-4111-8111-111111111111'),
  ('c1ab0000-0000-4000-8000-000000000005', '22222222-2222-4222-8222-222222222222'),
  ('c1ab0000-0000-4000-8000-000000000002', '66666666-6666-4666-8666-666666666666')
on conflict do nothing;

-- ===== play sessions: today, upcoming, past (with results) in the new clubs =====
do $$
declare
  ha_court uuid := (select id from public.courts where status = 'published' and province_code = '01' and district_code = '003' order by name limit 1);
  ha_court2 uuid := (select id from public.courts where status = 'published' and province_code = '01' order by name offset 5 limit 1);
  hcm_court uuid := (select id from public.courts where status = 'published' and province_code = '79' and district_code = '778' order by name limit 1);
  hcm_court2 uuid := (select id from public.courts where status = 'published' and province_code = '79' order by name offset 3 limit 1);
  day0 timestamptz := (date_trunc('day', now() at time zone 'Asia/Ho_Chi_Minh') at time zone 'Asia/Ho_Chi_Minh');  -- Vietnam midnight, so +19 hours is 19:00 local
begin
  ha_court := coalesce(ha_court, ha_court2);
  hcm_court := coalesce(hcm_court, hcm_court2);
  if ha_court is null or hcm_court is null then return; end if;
  insert into public.play_sessions (id, club_id, host_id, court_id, title, starts_at, ends_at, max_slots, min_level, max_level, total_cost_vnd, visibility) values
    -- today (evening; later than "now" for most of the day so it shows as upcoming)
    ('a5e55100-0000-4000-8000-000000000011', 'c1ab0000-0000-4000-8000-000000000003', '44444444-4444-4444-8444-444444444444', ha_court,
     'Hồ Tây tối nay', greatest(day0 + interval '19 hours', now() + interval '3 hours'), greatest(day0 + interval '21 hours', now() + interval '5 hours'), 6, null, null, 300000, 'club'),
    ('a5e55100-0000-4000-8000-000000000012', 'c1ab0000-0000-4000-8000-000000000003', '44444444-4444-4444-8444-444444444444', ha_court,
     'Chủ nhật sáng Hồ Tây', day0 + interval '5 days 7 hours', day0 + interval '5 days 9 hours', 8, null, null, 360000, 'public'),
    ('a5e55100-0000-4000-8000-000000000013', 'c1ab0000-0000-4000-8000-000000000004', '5eed0000-0000-4000-8000-000000000003', ha_court2,
     'Thanh Xuân advanced doubles', day0 + interval '6 days 19 hours', day0 + interval '6 days 21 hours', 4, 4, 7, 320000, 'club'),
    ('a5e55100-0000-4000-8000-000000000014', 'c1ab0000-0000-4000-8000-000000000005', '55555555-5555-4555-8555-555555555555', hcm_court,
     'Q7 after-work games', greatest(day0 + interval '18 hours', now() + interval '2 hours'), greatest(day0 + interval '20 hours', now() + interval '4 hours'), 6, null, 4, 360000, 'public'),
    ('a5e55100-0000-4000-8000-000000000015', 'c1ab0000-0000-4000-8000-000000000006', '66666666-6666-4666-8666-666666666666', hcm_court2,
     'Thủ Đức ladder night', day0 + interval '2 days 19 hours', day0 + interval '2 days 21 hours', 4, 5, 7, 400000, 'club'),
    -- past sessions with results
    ('a5e55100-0000-4000-8000-000000000016', 'c1ab0000-0000-4000-8000-000000000003', '44444444-4444-4444-8444-444444444444', ha_court,
     'Hồ Tây (played last week)', now() - interval '6 days', now() - interval '6 days' + interval '2 hours', 4, null, null, 240000, 'club'),
    ('a5e55100-0000-4000-8000-000000000017', 'c1ab0000-0000-4000-8000-000000000005', '55555555-5555-4555-8555-555555555555', hcm_court,
     'Q7 Saturday (played)', now() - interval '4 days', now() - interval '4 days' + interval '2 hours', 4, null, null, 280000, 'public')
  on conflict do nothing;

  -- Participants: the host + active club members up to capacity; the 4-slot Thanh Xuân and Thủ Đức sessions are full
  -- with two on the waitlist. player1 plays in today's Hồ Tây session.
  insert into public.session_participants (session_id, user_id, status, created_at)
  select s.id, m.user_id,
    case when m.n <= s.max_slots then 'joined' else 'waitlist' end,
    now() - make_interval(mins => (90 - m.n)::int)
  from public.play_sessions s
  join lateral (
    select user_id, row_number() over (order by (user_id = s.host_id) desc, (user_id = '11111111-1111-4111-8111-111111111111') desc, user_id) as n
    from public.club_members where club_id = s.club_id and status = 'active'
  ) m on m.n <= s.max_slots + case when s.id in ('a5e55100-0000-4000-8000-000000000013', 'a5e55100-0000-4000-8000-000000000015') then 2 else 0 end
  where s.id in ('a5e55100-0000-4000-8000-000000000011', 'a5e55100-0000-4000-8000-000000000013', 'a5e55100-0000-4000-8000-000000000014',
                 'a5e55100-0000-4000-8000-000000000015', 'a5e55100-0000-4000-8000-000000000016', 'a5e55100-0000-4000-8000-000000000017')
    and (s.id not in ('a5e55100-0000-4000-8000-000000000011', 'a5e55100-0000-4000-8000-000000000014') or m.n <= 4)
  on conflict do nothing;
  insert into public.session_participants (session_id, user_id, status)
  select 'a5e55100-0000-4000-8000-000000000012', id, 'joined' from public.profiles
  where id in ('44444444-4444-4444-8444-444444444444', '11111111-1111-4111-8111-111111111111')
  on conflict do nothing;

  -- Results for the two past sessions: one confirmed, one pending each.
  for i in 0..1 loop
    declare
      sid uuid := ('a5e55100-0000-4000-8000-0000000000' || (16 + i))::uuid;
      mid1 uuid := ('ae7c4000-0000-4000-8000-0000000000' || (11 + i * 2))::uuid;
      mid2 uuid := ('ae7c4000-0000-4000-8000-0000000000' || (12 + i * 2))::uuid;
      u uuid[];
    begin
      select array_agg(user_id order by (user_id = host_id) desc, user_id) into u
      from (select sp.user_id, s.host_id from public.session_participants sp join public.play_sessions s on s.id = sp.session_id
            where sp.session_id = sid and sp.status = 'joined') x;
      if cardinality(u) = 4 then
        insert into public.session_matches (id, session_id, recorded_by, status, confirmed_by, resolved_at) values
          (mid1, sid, u[1], 'confirmed', u[3], now()),
          (mid2, sid, u[1], 'pending', null, null) on conflict do nothing;
        insert into public.match_players (match_id, user_id, side)
        select m, u[k], case when k in (1, 2) then 'a' else 'b' end
        from unnest(array[mid1, mid2]) m, generate_series(1, 4) k on conflict do nothing;
        insert into public.match_games (match_id, game_no, score_a, score_b) values
          (mid1, 1, 21, 15), (mid1, 2, 19, 21), (mid1, 3, 21, 18), (mid2, 1, 21, 10), (mid2, 2, 21, 17) on conflict do nothing;
      end if;
    end;
  end loop;
end $$;

-- ===== court reviews: ~3 per court on 20 courts (10 per city), ratings 3..5 with occasional 2 =====
insert into public.court_reviews (court_id, user_id, rating, body, created_at)
select c.id, p.id, 3 + ((c.rn + p.n) % 3) - case when (c.rn * p.n) % 11 = 0 then 1 else 0 end,
  (array['Sân rộng, sàn tốt, đèn sáng.','Giá hợp lý, chỗ giữ xe thoải mái.','Hơi đông vào cuối tuần nhưng chủ sân thân thiện.',
         'Good lighting and clean floor, would come again.','Parking is tight in the evening.','Mái cao, không bị gió lùa.'])[1 + (c.rn + p.n) % 6],
  now() - make_interval(days => ((c.rn * 2 + p.n) % 25)::int)
from (select id, row_number() over (partition by province_code order by name) as rn from public.courts where status = 'published') c
join lateral (
  select id, row_number() over (order by id) as n from public.profiles
  where id::text like '5eed0000-%' and (province_code = (select province_code from public.courts where id = c.id))
  order by id limit 12
) p on (p.n + c.rn) % 4 in (0, 1, 2)
where c.rn <= 10 and (p.n + c.rn) % 4 <> 3
on conflict (court_id, user_id) do nothing;
insert into public.court_reviews (court_id, user_id, rating, body)
select id, '11111111-1111-4111-8111-111111111111', 5, 'Sân quen của nhóm mình, rất ưng!'
from public.courts where status = 'published' and province_code = '01' order by name limit 1
on conflict (court_id, user_id) do nothing;

-- ===== feed: images, extra comments and likes =====
-- Image files (placeholder PNGs) are uploaded to the post-images bucket by scripts/seed-media.mjs.
-- 40 of the most recent posts carry 1-3 images (paths only; the files are uploaded by scripts/seed-media.mjs).
update public.posts p set images = (
  select array_agg(p.author_id::text || '/seed-' || k || '.png') from generate_series(1, 1 + (x.rn % 3)::int) k)
from (select id, row_number() over (order by created_at desc) as rn from public.posts) x
where p.id = x.id and x.rn <= 40 and x.rn % 2 = 1 and cardinality(p.images) = 0;

insert into public.post_comments (post_id, author_id, body, created_at)
select p.id, ('5eed0000-0000-4000-8000-' || lpad((((row_number() over (order by p.created_at desc)) * 3 % 30) + 1)::text, 12, '0'))::uuid,
       (array['Chuẩn luôn!', 'Mình cũng đang tìm người đánh, nhắn nhé.', 'Nice shot!', 'Sân này mình đánh rồi, ok lắm.'])[1 + (row_number() over (order by p.created_at desc))::int % 4],
       p.created_at + interval '10 minutes'
from (select * from public.posts order by created_at desc limit 30) p
where not exists (select 1 from public.post_comments c where c.post_id = p.id);
insert into public.post_likes (post_id, user_id)
select p.id, u.id
from (select * from public.posts where author_id in ('11111111-1111-4111-8111-111111111111', '44444444-4444-4444-8444-444444444444') order by created_at desc limit 10) p
cross join (select id from public.profiles where id::text like '5eed0000-%' order by id limit 5) u
on conflict do nothing;

-- ===== play invites in every state (pending already seeded in seed_partners.sql) =====
insert into public.play_invites (id, sender_id, recipient_id, message, proposed_at) values
  ('1a1a0000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', '44444444-4444-4444-8444-444444444444', 'Doubles tonight at Hồ Tây?', now() + interval '1 day'),
  ('1a1a0000-0000-4000-8000-000000000002', '5eed0000-0000-4000-8000-000000000007', '11111111-1111-4111-8111-111111111111', 'Rally this Sunday?', now() + interval '4 days'),
  ('1a1a0000-0000-4000-8000-000000000003', '11111111-1111-4111-8111-111111111111', '5eed0000-0000-4000-8000-000000000009', 'Practice on Thursday evening?', now() + interval '2 days'),
  ('1a1a0000-0000-4000-8000-000000000004', '66666666-6666-4666-8666-666666666666', '55555555-5555-4555-8555-555555555555', 'Want to try a mixed game?', now() + interval '3 days'),
  ('1a1a0000-0000-4000-8000-000000000005', '22222222-2222-4222-8222-222222222222', '66666666-6666-4666-8666-666666666666', 'Q1 courts on Saturday?', now() + interval '5 days')
on conflict do nothing;
update public.play_invites set status = 'accepted', responded_at = now() - interval '1 hour'
  where id in ('1a1a0000-0000-4000-8000-000000000001', '1a1a0000-0000-4000-8000-000000000004') and status = 'pending';
update public.play_invites set status = 'declined', responded_at = now() - interval '2 hours'
  where id in ('1a1a0000-0000-4000-8000-000000000002', '1a1a0000-0000-4000-8000-000000000005') and status = 'pending';

-- ===== chats: player1 <-> player3 (with an image), player1 <-> seed7, player3 <-> player5 =====
-- user_a < user_b is enforced, so order the ids.
insert into public.conversations (id, user_a, user_b, last_message_at)
select v.id::uuid, least(v.x::uuid, v.y::uuid), greatest(v.x::uuid, v.y::uuid), now()
from (values
  ('c0c0c0c0-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111', '44444444-4444-4444-8444-444444444444'),
  ('c0c0c0c0-0000-4000-8000-000000000003', '11111111-1111-4111-8111-111111111111', '5eed0000-0000-4000-8000-000000000007'),
  ('c0c0c0c0-0000-4000-8000-000000000004', '44444444-4444-4444-8444-444444444444', '66666666-6666-4666-8666-666666666666')
) v (id, x, y)
on conflict do nothing;
insert into public.messages (conversation_id, sender_id, body, image_path, client_id, created_at)
select m.conv::uuid, m.sender::uuid, m.body, m.img, gen_random_uuid(), now() - make_interval(mins => m.ago::int)
from (values
  ('c0c0c0c0-0000-4000-8000-000000000002', '44444444-4444-4444-8444-444444444444', 'Mình accept lời mời rồi, 19h tối nay nhé!', null, 50),
  ('c0c0c0c0-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111', 'OK, mình mang cầu. Sân này nhìn ổn không?', null, 40),
  ('c0c0c0c0-0000-4000-8000-000000000002', '44444444-4444-4444-8444-444444444444', '', 'c0c0c0c0-0000-4000-8000-000000000002/seed-court.png', 30),
  ('c0c0c0c0-0000-4000-8000-000000000002', '44444444-4444-4444-8444-444444444444', 'Ảnh sân hôm qua, đẹp đúng không?', null, 29),
  ('c0c0c0c0-0000-4000-8000-000000000003', '5eed0000-0000-4000-8000-000000000007', 'Hi! Thanks for the invite reply earlier.', null, 120),
  ('c0c0c0c0-0000-4000-8000-000000000003', '11111111-1111-4111-8111-111111111111', 'No problem, maybe next week.', null, 110),
  ('c0c0c0c0-0000-4000-8000-000000000004', '66666666-6666-4666-8666-666666666666', 'Bạn có đi Q7 Feather tuần này không?', null, 15)
) m (conv, sender, body, img, ago)
where not exists (select 1 from public.messages x where x.conversation_id = m.conv::uuid);
-- Read state: player1 has read everything in chat 2 and 3 except the last two image/text lines of chat 2 (unread badge).
update public.conversations c set
  a_read_seq = case when c.user_a = '11111111-1111-4111-8111-111111111111' and c.id = 'c0c0c0c0-0000-4000-8000-000000000002'
                    then (select coalesce(min(seq), 1) - 1 from public.messages where conversation_id = c.id and sender_id <> c.user_a and seq > (select min(seq) from public.messages where conversation_id = c.id) + 1)
                    else (select coalesce(max(seq), 0) from public.messages where conversation_id = c.id) end,
  b_read_seq = case when c.user_b = '11111111-1111-4111-8111-111111111111' and c.id = 'c0c0c0c0-0000-4000-8000-000000000002'
                    then (select coalesce(min(seq), 1) - 1 from public.messages where conversation_id = c.id and sender_id <> c.user_b and seq > (select min(seq) from public.messages where conversation_id = c.id) + 1)
                    else (select coalesce(max(seq), 0) from public.messages where conversation_id = c.id) end
where c.id in ('c0c0c0c0-0000-4000-8000-000000000002', 'c0c0c0c0-0000-4000-8000-000000000003');

-- ===== notifications for player1 and admin (unread + read) =====
insert into public.notifications (user_id, actor_id, type, data, read_at, created_at) values
  ('11111111-1111-4111-8111-111111111111', '44444444-4444-4444-8444-444444444444', 'message', '{"title":"Player Three sent you a message"}', null, now() - interval '30 minutes'),
  ('11111111-1111-4111-8111-111111111111', '5eed0000-0000-4000-8000-000000000002', 'like', '{"title":"Một người đã thích bài viết của bạn"}', null, now() - interval '3 hours'),
  ('11111111-1111-4111-8111-111111111111', '5eed0000-0000-4000-8000-000000000004', 'comment', '{"title":"Có bình luận mới trên bài viết của bạn"}', null, now() - interval '5 hours'),
  ('11111111-1111-4111-8111-111111111111', null, 'session_reminder', '{"title":"Hồ Tây tối nay bắt đầu sau 3 giờ"}', now() - interval '1 day', now() - interval '1 day 2 hours'),
  ('11111111-1111-4111-8111-111111111111', null, 'warning', '{"title":"Please keep posts on topic (sample warning)"}', now() - interval '2 days', now() - interval '3 days'),
  ('33333333-3333-4333-8333-333333333333', null, 'warning', '{"title":"3 open reports waiting in the moderation queue"}', null, now() - interval '10 minutes');

-- ===== moderation: more reports (open, actioned, dismissed) and one blocked pair =====
insert into public.reports (id, reporter_id, target_type, target_id, target_user_id, reason, details, status, handled_by, handled_at, created_at)
select 'aaaaaaaa-0000-4000-8000-000000000004', '44444444-4444-4444-8444-444444444444', 'post', p.id, p.author_id, 'spam', 'Quảng cáo lặp lại.', 'open', null, null, now() - interval '5 hours'
from (select id, author_id from public.posts where author_id = '5eed0000-0000-4000-8000-000000000011' order by created_at desc limit 1) p
on conflict (id) do nothing;
insert into public.reports (id, reporter_id, target_type, target_id, target_user_id, reason, details, status, handled_by, handled_at, created_at) values
  ('aaaaaaaa-0000-4000-8000-000000000005', '55555555-5555-4555-8555-555555555555', 'user', '66666666-6666-4666-8666-666666666666', '66666666-6666-4666-8666-666666666666', 'harassment', 'Rude in chat.', 'open', null, null, now() - interval '3 hours'),
  ('aaaaaaaa-0000-4000-8000-000000000006', '11111111-1111-4111-8111-111111111111', 'user', '5eed0000-0000-4000-8000-000000000020', '5eed0000-0000-4000-8000-000000000020', 'other', 'Fake profile photo.', 'dismissed', '33333333-3333-4333-8333-333333333333', now() - interval '1 day', now() - interval '2 days'),
  ('aaaaaaaa-0000-4000-8000-000000000007', '22222222-2222-4222-8222-222222222222', 'user', '5eed0000-0000-4000-8000-000000000018', '5eed0000-0000-4000-8000-000000000018', 'spam', 'Mass-messaging.', 'actioned', '33333333-3333-4333-8333-333333333333', now() - interval '1 day', now() - interval '2 days')
on conflict (id) do nothing;
insert into public.admin_actions (actor_id, action, report_id, target_type, target_id)
select '33333333-3333-4333-8333-333333333333', a.action, a.rid::uuid, 'user', a.tid::uuid
from (values ('dismiss', 'aaaaaaaa-0000-4000-8000-000000000006', '5eed0000-0000-4000-8000-000000000020'),
             ('warn_user', 'aaaaaaaa-0000-4000-8000-000000000007', '5eed0000-0000-4000-8000-000000000018')) a (action, rid, tid)
where not exists (select 1 from public.admin_actions where report_id = a.rid::uuid);

-- player4 blocked player5 (try: player5 cannot message player4; they vanish from each other's search).
insert into public.user_blocks (blocker_id, blocked_id)
values ('55555555-5555-4555-8555-555555555555', '66666666-6666-4666-8666-666666666666')
on conflict do nothing;
