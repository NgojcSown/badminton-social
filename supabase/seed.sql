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

-- ===== users / profiles (added by later tasks) =====

-- ===== courts (added by later tasks) =====

-- ===== clubs (added by later tasks) =====
