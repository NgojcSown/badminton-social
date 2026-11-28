-- Seed data for `supabase db reset`. Later tasks append their own sections below (users, courts, clubs).

-- ===== regions: Hà Nội + TP.HCM districts =====
-- Source: General Statistics Office of Viet Nam (GSO) administrative unit codes,
-- district level as of 2024 (before the 2025 two-level reform). 30 + 22 = 52 rows.
insert into public.regions (province_code, province_name_vi, province_name_en, district_code, district_name_vi, district_name_en) values
  ('01', 'Hà Nội', 'Hanoi', '001', 'Ba Đình', 'Ba Dinh District'),
  ('01', 'Hà Nội', 'Hanoi', '002', 'Hoàn Kiếm', 'Hoan Kiem District'),
  ('01', 'Hà Nội', 'Hanoi', '003', 'Tây Hồ', 'Tay Ho District'),
  ('01', 'Hà Nội', 'Hanoi', '004', 'Long Biên', 'Long Bien District'),
  ('01', 'Hà Nội', 'Hanoi', '005', 'Cầu Giấy', 'Cau Giay District'),
  ('01', 'Hà Nội', 'Hanoi', '006', 'Đống Đa', 'Dong Da District'),
  ('01', 'Hà Nội', 'Hanoi', '007', 'Hai Bà Trưng', 'Hai Ba Trung District'),
  ('01', 'Hà Nội', 'Hanoi', '008', 'Hoàng Mai', 'Hoang Mai District'),
  ('01', 'Hà Nội', 'Hanoi', '009', 'Thanh Xuân', 'Thanh Xuan District'),
  ('01', 'Hà Nội', 'Hanoi', '016', 'Sóc Sơn', 'Soc Son District'),
  ('01', 'Hà Nội', 'Hanoi', '017', 'Đông Anh', 'Dong Anh District'),
  ('01', 'Hà Nội', 'Hanoi', '018', 'Gia Lâm', 'Gia Lam District'),
  ('01', 'Hà Nội', 'Hanoi', '019', 'Nam Từ Liêm', 'Nam Tu Liem District'),
  ('01', 'Hà Nội', 'Hanoi', '020', 'Thanh Trì', 'Thanh Tri District'),
  ('01', 'Hà Nội', 'Hanoi', '021', 'Bắc Từ Liêm', 'Bac Tu Liem District'),
  ('01', 'Hà Nội', 'Hanoi', '250', 'Mê Linh', 'Me Linh District'),
  ('01', 'Hà Nội', 'Hanoi', '268', 'Hà Đông', 'Ha Dong District'),
  ('01', 'Hà Nội', 'Hanoi', '269', 'Sơn Tây', 'Son Tay Town'),
  ('01', 'Hà Nội', 'Hanoi', '271', 'Ba Vì', 'Ba Vi District'),
  ('01', 'Hà Nội', 'Hanoi', '272', 'Phúc Thọ', 'Phuc Tho District'),
  ('01', 'Hà Nội', 'Hanoi', '273', 'Đan Phượng', 'Dan Phuong District'),
  ('01', 'Hà Nội', 'Hanoi', '274', 'Hoài Đức', 'Hoai Duc District'),
  ('01', 'Hà Nội', 'Hanoi', '275', 'Quốc Oai', 'Quoc Oai District'),
  ('01', 'Hà Nội', 'Hanoi', '276', 'Thạch Thất', 'Thach That District'),
  ('01', 'Hà Nội', 'Hanoi', '277', 'Chương Mỹ', 'Chuong My District'),
  ('01', 'Hà Nội', 'Hanoi', '278', 'Thanh Oai', 'Thanh Oai District'),
  ('01', 'Hà Nội', 'Hanoi', '279', 'Thường Tín', 'Thuong Tin District'),
  ('01', 'Hà Nội', 'Hanoi', '280', 'Phú Xuyên', 'Phu Xuyen District'),
  ('01', 'Hà Nội', 'Hanoi', '281', 'Ứng Hòa', 'Ung Hoa District'),
  ('01', 'Hà Nội', 'Hanoi', '282', 'Mỹ Đức', 'My Duc District'),
  ('79', 'Thành phố Hồ Chí Minh', 'Ho Chi Minh City', '760', 'Quận 1', 'District 1'),
  ('79', 'Thành phố Hồ Chí Minh', 'Ho Chi Minh City', '761', 'Quận 12', 'District 12'),
  ('79', 'Thành phố Hồ Chí Minh', 'Ho Chi Minh City', '764', 'Gò Vấp', 'Go Vap District'),
  ('79', 'Thành phố Hồ Chí Minh', 'Ho Chi Minh City', '765', 'Bình Thạnh', 'Binh Thanh District'),
  ('79', 'Thành phố Hồ Chí Minh', 'Ho Chi Minh City', '766', 'Tân Bình', 'Tan Binh District'),
  ('79', 'Thành phố Hồ Chí Minh', 'Ho Chi Minh City', '767', 'Tân Phú', 'Tan Phu District'),
  ('79', 'Thành phố Hồ Chí Minh', 'Ho Chi Minh City', '768', 'Phú Nhuận', 'Phu Nhuan District'),
  ('79', 'Thành phố Hồ Chí Minh', 'Ho Chi Minh City', '769', 'Thành phố Thủ Đức', 'Thu Duc City'),
  ('79', 'Thành phố Hồ Chí Minh', 'Ho Chi Minh City', '770', 'Quận 3', 'District 3'),
  ('79', 'Thành phố Hồ Chí Minh', 'Ho Chi Minh City', '771', 'Quận 10', 'District 10'),
  ('79', 'Thành phố Hồ Chí Minh', 'Ho Chi Minh City', '772', 'Quận 11', 'District 11'),
  ('79', 'Thành phố Hồ Chí Minh', 'Ho Chi Minh City', '773', 'Quận 4', 'District 4'),
  ('79', 'Thành phố Hồ Chí Minh', 'Ho Chi Minh City', '774', 'Quận 5', 'District 5'),
  ('79', 'Thành phố Hồ Chí Minh', 'Ho Chi Minh City', '775', 'Quận 6', 'District 6'),
  ('79', 'Thành phố Hồ Chí Minh', 'Ho Chi Minh City', '776', 'Quận 8', 'District 8'),
  ('79', 'Thành phố Hồ Chí Minh', 'Ho Chi Minh City', '777', 'Bình Tân', 'Binh Tan District'),
  ('79', 'Thành phố Hồ Chí Minh', 'Ho Chi Minh City', '778', 'Quận 7', 'District 7'),
  ('79', 'Thành phố Hồ Chí Minh', 'Ho Chi Minh City', '783', 'Củ Chi', 'Cu Chi District'),
  ('79', 'Thành phố Hồ Chí Minh', 'Ho Chi Minh City', '784', 'Hóc Môn', 'Hoc Mon District'),
  ('79', 'Thành phố Hồ Chí Minh', 'Ho Chi Minh City', '785', 'Bình Chánh', 'Binh Chanh District'),
  ('79', 'Thành phố Hồ Chí Minh', 'Ho Chi Minh City', '786', 'Nhà Bè', 'Nha Be District'),
  ('79', 'Thành phố Hồ Chí Minh', 'Ho Chi Minh City', '787', 'Cần Giờ', 'Can Gio District')
on conflict (district_code) do nothing;

-- ===== users / profiles: local test accounts =====
-- Pre-confirmed users for local testing. Password for all of them: Password123!
-- The on_auth_user_created trigger creates the matching profiles rows.
insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change, email_change_token_current,
  phone_change, phone_change_token, reauthentication_token
) values
  ('11111111-1111-4111-8111-111111111111', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'player1@test.local', crypt('Password123!', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"display_name":"Player One","locale":"vi"}', now(), now(),
   '', '', '', '', '', '', '', ''),
  ('22222222-2222-4222-8222-222222222222', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'player2@test.local', crypt('Password123!', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"display_name":"Player Two","locale":"en"}', now(), now(),
   '', '', '', '', '', '', '', ''),
  ('33333333-3333-4333-8333-333333333333', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'admin@test.local', crypt('Password123!', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"display_name":"Admin","locale":"vi"}', now(), now(),
   '', '', '', '', '', '', '', '')
on conflict (id) do nothing;

insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
select u.id, u.id, u.id::text, 'email',
       jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true, 'phone_verified', false),
       now(), now(), now()
from auth.users u
where u.email in ('player1@test.local', 'player2@test.local', 'admin@test.local')
on conflict do nothing;

update public.profiles set role = 'admin' where id = '33333333-3333-4333-8333-333333333333';

-- Player profiles: Player One is fully onboarded and public; Player Two hides the district and is members-only.
-- Admin is onboarded too; new sign-ups hit the onboarding screen (use a fresh account to see it).
update public.profiles set skill_level = 4, play_style = 'doubles', handedness = 'right',
  bio = 'Weekend doubles player, always up for a rally.', province_code = '01', district_code = '005'
  where id = '11111111-1111-4111-8111-111111111111';
update public.profiles set skill_level = 3, play_style = 'mixed', handedness = 'left',
  bio = 'Learning the smash.', province_code = '79', district_code = '760',
  visibility = 'members', show_district = false
  where id = '22222222-2222-4222-8222-222222222222';
update public.profiles set skill_level = 6, play_style = 'singles', handedness = 'right',
  province_code = '01', district_code = '001'
  where id = '33333333-3333-4333-8333-333333333333';

-- ===== courts (added by later tasks) =====

-- ===== clubs (added by later tasks) =====

-- ===== reports: open items so the moderation queue is not empty for admin@test.local =====
insert into public.reports (id, reporter_id, target_type, target_id, target_user_id, reason, details, created_at) values
  ('aaaaaaaa-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'user',
   '22222222-2222-4222-8222-222222222222', '22222222-2222-4222-8222-222222222222', 'harassment',
   'Keeps sending unwanted invites after I declined.', now() - interval '2 hours'),
  ('aaaaaaaa-0000-4000-8000-000000000002', '22222222-2222-4222-8222-222222222222', 'post',
   'bbbbbbbb-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'spam',
   'Advertises a shuttlecock shop in every thread.', now() - interval '1 hour'),
  ('aaaaaaaa-0000-4000-8000-000000000003', '22222222-2222-4222-8222-222222222222', 'comment',
   'bbbbbbbb-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111', 'inappropriate',
   null, now() - interval '20 minutes')
on conflict (id) do nothing;

-- ===== notifications: a couple of unread items for player1 =====
insert into public.notifications (user_id, actor_id, type, data) values
  ('11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222', 'invite', '{"title":"Player Two invited you to play"}'),
  ('11111111-1111-4111-8111-111111111111', null, 'session_reminder', '{"title":"Your session starts in 1 hour"}');
