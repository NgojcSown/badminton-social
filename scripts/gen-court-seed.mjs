// Generates supabase/seed_courts.sql: fictional sample courts (is_sample = true) for Hà Nội and TP.HCM.
// Names, street numbers and phone numbers are invented (phones use the 0900 0xx xxx test range).
// Run `node scripts/gen-court-seed.mjs` and commit the output; `pnpm db:reset` loads it.
import { writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// [province, district_code, district label (vi), centre lat, centre lng, courts, streets]
const districts = [
  ["01", "001", "Ba Đình", 21.034, 105.814, 2, ["Đội Cấn", "Kim Mã", "Liễu Giai"]],
  ["01", "002", "Hoàn Kiếm", 21.0285, 105.8523, 2, ["Hàng Bài", "Lý Thường Kiệt"]],
  ["01", "003", "Tây Hồ", 21.07, 105.823, 2, ["Xuân Diệu", "Lạc Long Quân"]],
  ["01", "004", "Long Biên", 21.045, 105.89, 2, ["Nguyễn Văn Cừ", "Ngọc Lâm"]],
  ["01", "005", "Cầu Giấy", 21.036, 105.79, 3, ["Trần Thái Tông", "Xuân Thủy", "Nguyễn Khang"]],
  ["01", "006", "Đống Đa", 21.018, 105.828, 3, ["Tây Sơn", "Chùa Bộc", "Láng Hạ"]],
  ["01", "007", "Hai Bà Trưng", 21.007, 105.857, 2, ["Minh Khai", "Bạch Mai"]],
  ["01", "008", "Hoàng Mai", 20.974, 105.856, 3, ["Giải Phóng", "Tam Trinh", "Định Công"]],
  ["01", "009", "Thanh Xuân", 20.993, 105.81, 3, ["Nguyễn Trãi", "Khuất Duy Tiến", "Nguyễn Tuân"]],
  ["01", "019", "Nam Từ Liêm", 21.012, 105.765, 3, ["Lê Đức Thọ", "Mễ Trì", "Hàm Nghi"]],
  ["01", "021", "Bắc Từ Liêm", 21.069, 105.76, 3, ["Phạm Văn Đồng", "Cổ Nhuế", "Hoàng Quốc Việt"]],
  ["01", "268", "Hà Đông", 20.961, 105.768, 3, ["Quang Trung", "Tố Hữu", "Lê Trọng Tấn"]],
  ["01", "018", "Gia Lâm", 21.03, 105.94, 1, ["Ngô Xuân Quảng"]],
  ["01", "020", "Thanh Trì", 20.94, 105.85, 1, ["Ngọc Hồi"]],
  ["79", "760", "Quận 1", 10.777, 106.7, 2, ["Nguyễn Thị Minh Khai", "Trần Hưng Đạo"]],
  ["79", "770", "Quận 3", 10.784, 106.682, 2, ["Cách Mạng Tháng Tám", "Võ Văn Tần"]],
  ["79", "773", "Quận 4", 10.758, 106.705, 1, ["Khánh Hội"]],
  ["79", "774", "Quận 5", 10.754, 106.666, 1, ["Nguyễn Trãi"]],
  ["79", "775", "Quận 6", 10.746, 106.635, 1, ["Hậu Giang"]],
  [
    "79",
    "778",
    "Quận 7",
    10.737,
    106.722,
    3,
    ["Huỳnh Tấn Phát", "Nguyễn Thị Thập", "Lê Văn Lương"],
  ],
  ["79", "776", "Quận 8", 10.724, 106.628, 1, ["Phạm Hùng"]],
  ["79", "771", "Quận 10", 10.773, 106.667, 2, ["Ba Tháng Hai", "Sư Vạn Hạnh"]],
  ["79", "772", "Quận 11", 10.763, 106.65, 1, ["Lạc Long Quân"]],
  ["79", "761", "Quận 12", 10.867, 106.654, 3, ["Quang Trung", "Tô Ký", "Hà Huy Giáp"]],
  ["79", "765", "Bình Thạnh", 10.811, 106.709, 3, ["Điện Biên Phủ", "Phan Văn Trị", "Bạch Đằng"]],
  ["79", "764", "Gò Vấp", 10.838, 106.665, 3, ["Quang Trung", "Phan Văn Trị", "Lê Đức Thọ"]],
  ["79", "768", "Phú Nhuận", 10.799, 106.68, 2, ["Phan Xích Long", "Nguyễn Văn Trỗi"]],
  ["79", "766", "Tân Bình", 10.801, 106.652, 3, ["Cộng Hòa", "Trường Chinh", "Hoàng Văn Thụ"]],
  ["79", "767", "Tân Phú", 10.79, 106.628, 2, ["Lũy Bán Bích", "Tân Kỳ Tân Quý"]],
  [
    "79",
    "769",
    "Thành phố Thủ Đức",
    10.85,
    106.755,
    3,
    ["Võ Văn Ngân", "Kha Vạn Cân", "Nguyễn Duy Trinh"],
  ],
  ["79", "777", "Bình Tân", 10.765, 106.604, 2, ["Kinh Dương Vương", "Tỉnh Lộ 10"]],
];
const brands = [
  "Sân Cầu Lông Phượng Hoàng",
  "CLB Cầu Lông Sao Mai",
  "Nhà Thi Đấu Cầu Lông Tân Tiến",
  "Sân Cầu Lông Ngọc Lan",
  "Trung Tâm Cầu Lông Bình Minh",
  "Sân Cầu Lông Hải Âu",
  "CLB Cầu Lông Thăng Long",
  "Sân Cầu Lông Đại Phát",
  "Cầu Lông Sông Hồng",
  "Sân Cầu Lông Hoàng Gia",
  "Cầu Lông Vạn Xuân",
  "Sân Cầu Lông Kim Cương",
];
const hours = [
  ["05:30", "22:00"],
  ["06:00", "22:30"],
  ["05:00", "23:00"],
  ["06:00", "22:00"],
];

let seed = 7;
const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const q = (s) => `'${s.replaceAll("'", "''")}'`;

const rows = [];
let n = 0;
for (const [province, district, label, lat, lng, count, streets] of districts) {
  for (let i = 0; i < count; i++) {
    const brand = brands[n % brands.length];
    const name = `${brand} ${label}${count > 1 ? ` ${i + 1}` : ""}`;
    const street = streets[i % streets.length];
    const address = `${10 + Math.floor(rnd() * 380)} ${street}, ${label}`;
    const clat = (lat + (rnd() - 0.5) * 0.012).toFixed(6);
    const clng = (lng + (rnd() - 0.5) * 0.012).toFixed(6);
    const [open, close] = hours[n % hours.length];
    const day = `{"open":"${open}","close":"${close}"}`;
    const wk = `{"mon":${day},"tue":${day},"wed":${day},"thu":${day},"fri":${day},"sat":${day},"sun":${day}}`;
    const min = 50000 + 10000 * Math.floor(rnd() * 8);
    const max = min + 20000 + 10000 * Math.floor(rnd() * 8);
    const phone = `0900 0${String(10 + n).padStart(2, "0")} ${String(100 + ((n * 37) % 900))}`;
    const courts = 2 + Math.floor(rnd() * 10);
    rows.push(
      `  (${q(name)}, ${q(address)}, ${q(province)}, ${q(district)}, ${clat}, ${clng}, ${q(wk)}::jsonb, ${min}, ${max}, ${q(phone)}, ${courts})`,
    );
    n++;
  }
}

const sql = `-- GENERATED by scripts/gen-court-seed.mjs. Do not edit by hand.
-- ${rows.length} fictional sample courts (is_sample = true, published) across Hà Nội and TP.HCM districts.
-- Names, street numbers and phones are invented; coordinates are near each district centre.
insert into public.courts
  (name, address, province_code, district_code, lat, lng, opening_hours, price_min_vnd, price_max_vnd, phone, court_count, status, is_sample)
select v.*, 'published', true from (values
${rows.join(",\n")}
) as v(name, address, province_code, district_code, lat, lng, opening_hours, price_min_vnd, price_max_vnd, phone, court_count);
`;
const out = resolve(dirname(fileURLToPath(import.meta.url)), "../supabase/seed_courts.sql");
writeFileSync(out, sql);
console.log(`Wrote ${rows.length} courts to ${out}`);
