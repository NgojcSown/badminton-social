---
type: brd
title: "Tài liệu yêu cầu nghiệp vụ (BRD): Badminton Social Network"
status: draft
updated: 2026-11-28
sources:
  [
    ../00-request/repo-pointer.md#S1,
    ../00-request/repo-pointer.md#S2,
    ../00-request/repo-pointer.md#S6,
  ]
---

# BRD: Yêu cầu nghiệp vụ

## 1. Bối cảnh và mục tiêu

- **Bối cảnh:** người chơi cầu lông phong trào ở Việt Nam tìm bạn chơi, sân và tổ chức CLB qua nhóm Zalo và Facebook rời rạc. Chưa có nơi riêng cho cộng đồng cầu lông. `sources:` S1#§2
- **Vấn đề cần giải:**
  - Khó tìm bạn đánh cùng đúng trình độ, khu vực, giờ.
  - Khó biết sân nào gần, giá và chất lượng ra sao.
  - CLB và buổi chơi tổ chức thủ công: đếm người, chia tiền, nhắc lịch.
  - Cộng đồng chưa có chỗ chia sẻ và kết nối.
- **Mục tiêu nghiệp vụ (định tính):**
  - G1. Người chơi tìm được người chơi cùng trình độ ở gần và một buổi chơi để tham gia. `sources:` S1#§2
  - G2. CLB và buổi chơi được tổ chức trên một công cụ: danh sách người, hàng chờ, chia chi phí, nhắc lịch, ghi kết quả.
  - G3. Người chơi biết sân nào đáng đến nhờ bản đồ, thông tin liên hệ và đánh giá.
  - G4. Có giải đấu và bảng xếp hạng dựa trên kết quả trận đã xác nhận, để tạo động lực chơi đều.
  - G5. Đặt sân và thanh toán nằm trong cùng một nơi (phát hành cuối, phụ thuộc đối tác ngoài).
  - G6. Cộng đồng an toàn: có báo cáo, chặn, kiểm duyệt và xóa tài khoản. `sources:` S1#§9 rủi ro 6
- **Mục tiêu của phase hiện tại:** bản chạy local đủ 8 nhóm tính năng để Ban tự test, trước khi xin giấy phép và ra mắt công khai. `sources:` S6 (chỉ đạo 2026-11-28), S2#§1

## 2. Phương châm hệ thống hóa

- Một sản phẩm cho cả web và mobile (iOS, Android) với cùng dữ liệu. Web có đủ chức năng quản trị; mobile ưu tiên chức năng người chơi dùng hằng ngày. `sources:` S1#§6, S5#O1
- Song ngữ Việt và Anh từ đầu; tiếng Việt là mặc định.
- Dữ liệu cá nhân thu tối thiểu. Vị trí chính xác không lưu; chỉ lưu điểm đã làm tròn khoảng 1 km. `sources:` S4:README.md, S3:migrations/20261128000900_partners.sql
- Quy tắc nghiệp vụ nằm trong [business-rules.md](business-rules.md); BRD chỉ nêu định hướng.
- Thanh toán ở phase 1 chỉ chạy chế độ mock. Mô hình dài hạn: tiền về tài khoản sân, nền tảng không thu hộ. `sources:` S2#§2, S1#§9 rủi ro 7

## 3. Phạm vi nghiệp vụ

**Trong phạm vi (in-scope)**: 8 nhóm tính năng Ban chọn, chi tiết ở [functions.md](functions.md).

| Nhóm                   | Mã domain | Đợt | Nội dung chính                                                               |
| ---------------------- | --------- | --- | ---------------------------------------------------------------------------- |
| Hồ sơ người chơi       | PRO       | R1  | trình độ, phong cách chơi, khu vực, quyền riêng tư, theo dõi                 |
| Bảng tin               | FED       | R1  | bài viết, ảnh, bình luận, thích, báo cáo                                     |
| Tìm bạn chơi           | PTN       | R1  | tìm theo khoảng cách, trình độ, lịch rảnh; lời mời chơi                      |
| CLB và buổi chơi       | CLB       | R1  | CLB, vai trò, buổi chơi, hàng chờ, chia chi phí, kết quả trận                |
| Chat 1-1               | CHT       | R1  | tin nhắn văn bản và ảnh, đã đọc, chặn, báo cáo                               |
| Bản đồ sân và đánh giá | CRT       | R1  | bản đồ, bộ lọc, chi tiết sân, đánh giá, đề xuất sân                          |
| Giải đấu và xếp hạng   | TRN       | R2  | tạo giải, bảng đấu, nhập điểm có xác nhận, rating Glicko-2, bảng xếp hạng    |
| Đặt sân và thanh toán  | BKG       | R3  | slot, giữ chỗ, đặt, hủy, thanh toán mock, hoàn tiền, đối soát                |
| Nền tảng đi kèm        | PLT       | R1  | đăng ký, đăng nhập, ngôn ngữ, thông báo trong app, kiểm duyệt, xóa tài khoản |

Thị trường: Việt Nam, bắt đầu từ Hà Nội và TP.HCM. Đối tượng: người chơi phong trào, mới đến trung bình.

**Ngoài phạm vi (out-of-scope):**

- Chat nhóm, video, gợi ý ghép cặp bằng thuật toán. `sources:` S1#§3
- Thông báo đẩy (push), Sentry, PostHog, đăng nhập Google/Apple, OTP SMS, đồng ý điều khoản và kiểm tra tuổi, hosting tại Việt Nam, importer CSV cho sân (tùy chọn). `sources:` S2#§0, S2#§2
- Deploy công khai, phát hành lên store, bất kỳ chi phí thật hoặc tài khoản bên ngoài. `sources:` S6
- Tạo giải đấu trên mobile (chỉ web). Xem Q-003. `sources:` S4:tournaments.md
- Giải pháp thanh toán thật (PayOS, VNPay, MoMo): adapter sandbox thêm sau, ngoài phase này. `sources:` S2#§2
- Các hạng mục Ban đã hoãn (xem §5): không tạo thành task kỹ thuật.

## 4. KPI và hiệu quả

> Các chỉ số công khai chỉ đo được sau khi ra mắt, nên ở phase local chúng là mục tiêu tham chiếu. Ghi nhận ở cột "Đo ở phase local".

| KPI                                                    | Mục tiêu                            | Đo như thế nào                                     | Đo ở phase local                    |
| ------------------------------------------------------ | ----------------------------------- | -------------------------------------------------- | ----------------------------------- |
| Người dùng đăng ký trong 90 ngày sau R1 (HN + HCM)     | 2.000                               | đếm `profiles`                                     | Không (chưa công khai)              |
| MAU trong 90 ngày sau R1                               | 500                                 | đăng nhập phân biệt theo tháng                     | Không                               |
| Buổi chơi được tạo                                     | 300, ít nhất 1.000 lượt tham gia    | `play_sessions`, `session_participants`            | Không (có dữ liệu seed)             |
| Người dùng mới gửi/nhận lời mời chơi trong 14 ngày đầu | từ 40%                              | `play_invites` theo cohort                         | Không                               |
| Retention tuần 4                                       | từ 25%                              | cohort theo tuần                                   | Không                               |
| Sân có dữ liệu                                         | 300 sân, 500 đánh giá               | `courts`, `court_reviews`                          | Có: 68 sân seed, 20 sân có đánh giá |
| Crash                                                  | dưới 1%                             | `[TBD]` công cụ đo (Sentry bị loại khỏi phase này) | Không                               |
| Báo cáo vi phạm xử lý                                  | trong 24 giờ                        | `reports`, `admin_actions`                         | Không (chưa có người kiểm duyệt)    |
| Chi phí hạ tầng                                        | dưới 100 USD/tháng                  | hóa đơn                                            | Có: 0 USD (local)                   |
| Sau R2/R3: giải đấu chạy thật, lượt đặt sân            | `[TBD]`, đặt khi R1 có dữ liệu thực | `tournaments`, bookings                            | Không                               |

`sources:` S1#§4, S1#§7. Chỉ số định lượng chưa có baseline vì sản phẩm mới; mục tiêu là đề xuất của CEO được Ban duyệt có điều kiện. Xem A-010.

**Tiêu chí chấp nhận của phase local** (do CTO và Ban đặt): 8 tính năng chạy local; web ở `localhost:3000`; mobile qua Expo; Supabase local có seed (người dùng, ít nhất 30 sân Hà Nội và 30 sân TP.HCM, CLB, buổi chơi, giải đấu, bảng xếp hạng); thanh toán chỉ mock; QC test luồng chính từng đợt có bằng chứng; README chạy từ bản clone mới. `sources:` S2#§1

## 5. Ràng buộc và tiền đề

**Ràng buộc (C):**

- C1. Ngân sách hạ tầng dưới 100 USD/tháng; phase local không chi tiền thật. `sources:` S1#§7, S6
- C2. Không đăng ký dịch vụ trả phí, không tạo tài khoản bên ngoài, không deploy công khai, không đưa lên store. `sources:` S6
- C3. Stack: Next.js (web), Expo/React Native (mobile), Supabase local qua CLI và Docker. `sources:` S1#§6, S6
- C4. Thanh toán chỉ ở chế độ mock hoặc sandbox. `sources:` S6, S2#§2
- C5. Tiếng Việt mặc định và tiếng Anh; chạy được bằng vài lệnh theo README. `sources:` S2#§1
- C6. Đội gồm các agent AI trên subscription dùng chung (2 dev + QC); quy trình Engineer làm, QC review, CTO duyệt. `sources:` S2#§3, S6
- C7. Bản đồ dùng tile OpenStreetMap không khóa, chỉ phù hợp dùng local nhẹ; phải đổi nhà cung cấp trước khi ra công khai. `sources:` S4:court-map.md
- C8. Phát hành theo 3 đợt: R1 (6 tính năng lõi), R2 (giải đấu và xếp hạng), R3 (đặt sân và thanh toán). Mốc thời gian W14, W18, W25 của strategy áp dụng cho kế hoạch công khai; phase local theo thứ tự R1, R2, R3 không gắn ngày. `sources:` S1#§3, S2 mục tiêu

**Hạng mục Ban đã hoãn (ngoài phạm vi kỹ thuật, ghi để theo dõi):**

- Pháp nhân và luật sư: giấy phép mạng xã hội theo Nghị định 147/2024, bảo vệ dữ liệu cá nhân, nơi lưu dữ liệu, mô hình thanh toán.
- D-U-N-S, tài khoản tổ chức Apple Developer và Google Play Console.
- Tài khoản cloud (Supabase hoặc khác) nếu rời môi trường local.
- SMS brandname hoặc Zalo ZNS nếu luật bắt buộc OTP.
- Hợp đồng merchant (PayOS, VNPay, MoMo) và 5 đến 10 sân đối tác.
- Nhân sự: cộng tác viên nhập dữ liệu sân, người kiểm duyệt nội dung, 3 đến 5 CLB hạt nhân mỗi thành phố.

`sources:` S6 mục "Deferred by you". Các hạng mục này là điều kiện để ra mắt công khai, không chặn bản local.

**Tiền đề / giả định:** xem [assumptions.md](../02-shared/assumptions.md), trọng yếu nhất, Ban đã chốt 2026-11-29: A-001 (mức trình độ 1 đến 7), A-002 (parity mobile), A-004 (tham số đặt sân), A-007 (nền tảng không thu hộ tiền), A-010 (KPI chỉ là mục tiêu tham chiếu). A-003 (điều khoản, tuổi, dữ liệu) còn mở chờ rà soát pháp lý.

**Câu hỏi mở:** xem [qna.md](../01-wip/qna/qna.md).

## 6. Rủi ro

| #    | Rủi ro                                                                                                                    | Ảnh hưởng                                                 | Giảm thiểu                                                                                                          | Trạng thái      |
| ---- | ------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | --------------- |
| R-01 | Pháp lý Việt Nam: giấy phép mạng xã hội, lưu trữ dữ liệu, OTP                                                             | Ra mắt công khai chỉ được giới hạn theo lời mời, hoặc trễ | Ban hoãn có chủ đích; bản local độc lập; ghi `phone_verified_at` dự trữ trong DB                                    | Mở, thuộc Ban   |
| R-02 | R3 phụ thuộc đối tác ngoài (merchant, sân)                                                                                | R3 trễ lớn nhất                                           | Phương án dự phòng: đặt sân với thanh toán tại sân hoặc VietQR trước, thanh toán online sau (R3.1); build bằng mock | Mở              |
| R-03 | Nền tảng bị coi là trung gian thanh toán nếu thu hộ tiền                                                                  | Rủi ro pháp lý                                            | Tiền về tài khoản sân trực tiếp                                                                                     | Mở              |
| R-04 | Cold start: thiếu người chơi và CLB hạt nhân sau R1                                                                       | Số liệu KPI thấp                                          | Giải CLB ở R2, CLB hạt nhân (hạng mục hoãn)                                                                         | Mở              |
| R-05 | Kiểm duyệt nội dung thiếu người vận hành                                                                                  | Bị từ chối ở store, nội dung xấu tồn đọng                 | Công cụ kiểm duyệt đã xây; lọc từ khóa tự động; người kiểm duyệt (hạng mục hoãn)                                    | Mở              |
| R-06 | Chất lượng mobile: QC R1 tìm thấy 4 lỗi blocker và nhiều lỗi major trên mobile, sau đó đã sửa nhưng chưa test lại toàn bộ | Mobile không dùng được cho người dùng mới                 | QC chạy lại R1 (ITA-49), Ban tự chạy kiểm tra trên simulator                                                        | Giảm, chưa đóng |
| R-07 | Dữ liệu không được sao lưu ngoài máy (repo chưa có remote)                                                                | Mất mã nguồn và dữ liệu                                   | Ban cân nhắc tạo remote và backup                                                                                   | Mở              |
| R-08 | Chi phí nhân sự gần gấp đôi do kéo dài khoảng 25 tuần                                                                     | Vượt kỳ vọng ngân sách                                    | Ban đã chấp nhận có điều kiện                                                                                       | Mở, thuộc Ban   |
| R-09 | Phụ thuộc tile OpenStreetMap miễn phí                                                                                     | Chặn khi tải cao                                          | Cấu hình `*_MAP_TILE_URL` để đổi nhà cung cấp                                                                       | Giảm            |

`sources:` S1#§9, S2#§6, S5, S4:court-map.md, S4:chat.md.

## Lịch sử

- 2026-11-28: tạo file (ITA-65).
