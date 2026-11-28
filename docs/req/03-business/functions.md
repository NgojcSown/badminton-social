---
type: business-function
title: "Danh mục nghiệp vụ và chức năng nghiệp vụ: Badminton Social Network"
status: draft
updated: 2026-11-28
sources:
  [
    brd.md,
    ../00-request/repo-pointer.md#S1,
    ../00-request/repo-pointer.md#S3,
    ../00-request/repo-pointer.md#S4,
  ]
---

# Business functions

> Mỗi `BF` là một việc nghiệp vụ cần làm được. Domain là cây canonical của dự án (xem [AGENTS.md](../AGENTS.md) mục E). Cột Đợt: R1, R2, R3. Cột Nguồn là nguồn gốc của BF.

## 1. Danh mục nghiệp vụ

| Mã       | Nghiệp vụ                      | Mô tả ngắn                                                                        |
| -------- | ------------------------------ | --------------------------------------------------------------------------------- |
| B-PLT-01 | Tài khoản và an toàn cộng đồng | Đăng ký, đăng nhập, ngôn ngữ, thông báo, báo cáo, chặn, kiểm duyệt, xóa tài khoản |
| B-PRO-01 | Hồ sơ người chơi               | Thông tin chơi, khu vực, riêng tư, quan hệ theo dõi                               |
| B-FED-01 | Bảng tin cộng đồng             | Chia sẻ và tương tác                                                              |
| B-PTN-01 | Tìm bạn chơi                   | Tìm người phù hợp và mời chơi                                                     |
| B-CLB-01 | CLB và buổi chơi               | Tổ chức nhóm, buổi chơi, chia chi phí, ghi kết quả                                |
| B-CHT-01 | Nhắn tin riêng                 | Trao đổi 1-1                                                                      |
| B-CRT-01 | Thông tin sân                  | Khám phá, đánh giá, quản trị dữ liệu sân                                          |
| B-TRN-01 | Giải đấu và xếp hạng           | Tổ chức giải, tính rating, bảng xếp hạng                                          |
| B-BKG-01 | Đặt sân và thanh toán          | Đặt, trả tiền, hoàn tiền, đối soát                                                |

## 2. Danh mục chức năng nghiệp vụ

| BF-ID      | Chức năng nghiệp vụ                    | Thuộc    | Mô tả (làm được gì)                                                         | Đợt    | Nguồn                                           |
| ---------- | -------------------------------------- | -------- | --------------------------------------------------------------------------- | ------ | ----------------------------------------------- |
| BF-PLT-001 | Đăng ký tài khoản                      | B-PLT-01 | Tạo tài khoản bằng email và mật khẩu, xác nhận qua email                    | R1     | S2#§1 mục 5, S4:README.md#Auth                  |
| BF-PLT-002 | Đăng nhập, đăng xuất, đặt lại mật khẩu | B-PLT-01 | Vào và thoát tài khoản; lấy lại quyền truy cập qua email                    | R1     | S4:README.md#Auth                               |
| BF-PLT-003 | Chọn ngôn ngữ giao diện                | B-PLT-01 | Dùng tiếng Việt hoặc tiếng Anh, lưu theo tài khoản                          | R1     | S1#§2, S4:README.md#Adding-translations         |
| BF-PLT-004 | Nhận thông báo trong app               | B-PLT-01 | Xem hộp thư thông báo, số chưa đọc, đánh dấu đã đọc, bật/tắt theo loại      | R1     | S4:safety.md                                    |
| BF-PLT-005 | Báo cáo nội dung hoặc người dùng       | B-PLT-01 | Gửi báo cáo bài viết, bình luận, đánh giá, người dùng, hội thoại            | R1     | S4:safety.md, S4:feed.md                        |
| BF-PLT-006 | Chặn người dùng                        | B-PLT-01 | Ngăn một người liên hệ hoặc nhìn thấy mình                                  | R1     | S4:safety.md, S4:chat.md                        |
| BF-PLT-007 | Kiểm duyệt nội dung và tài khoản       | B-PLT-01 | Xử lý hàng đợi báo cáo: bỏ qua, ẩn, gỡ, cảnh cáo, cấm; có nhật ký           | R1     | S4:safety.md                                    |
| BF-PLT-008 | Lọc từ khóa tự động                    | B-PLT-01 | Gắn cờ nội dung có từ nhạy cảm vào hàng đợi, không chặn đăng                | R1     | S4:feed.md                                      |
| BF-PLT-009 | Xóa tài khoản                          | B-PLT-01 | Người dùng tự xóa tài khoản và dữ liệu cá nhân                              | R1     | S1#§3, S4:safety.md                             |
| BF-PRO-001 | Hoàn tất onboarding                    | B-PRO-01 | Người mới nhập trình độ và khu vực trước khi dùng app                       | R1     | S3:player_profile, S5 D1                        |
| BF-PRO-002 | Quản lý hồ sơ cá nhân                  | B-PRO-01 | Sửa trình độ, phong cách chơi, tay thuận, giới thiệu, khu vực, ảnh đại diện | R1     | S4:README.md (What to try 1)                    |
| BF-PRO-003 | Đặt quyền riêng tư hồ sơ               | B-PRO-01 | Chọn hồ sơ công khai hoặc chỉ thành viên; ẩn hoặc hiện quận                 | R1     | S3:migrations/20261128000700_player_profile.sql |
| BF-PRO-004 | Theo dõi và bỏ theo dõi                | B-PRO-01 | Theo dõi người chơi khác để xem bài của họ                                  | R1     | S3:migrations/20261128000700_player_profile.sql |
| BF-PRO-005 | Xem hồ sơ người chơi khác              | B-PRO-01 | Xem thông tin công khai, rating, trận đã chơi                               | R1, R2 | S3:apps/web/app/players/[id]                    |
| BF-FED-001 | Đăng bài                               | B-FED-01 | Viết bài có chữ và tối đa 4 ảnh                                             | R1     | S4:feed.md                                      |
| BF-FED-002 | Xem bảng tin                           | B-FED-01 | Xem bài của người mình theo dõi hoặc người cùng tỉnh                        | R1     | S4:feed.md                                      |
| BF-FED-003 | Bình luận                              | B-FED-01 | Bình luận một cấp, tác giả bài xóa được bình luận dưới bài                  | R1     | S4:feed.md                                      |
| BF-FED-004 | Thích bài                              | B-FED-01 | Thích và bỏ thích, đếm số lượt                                              | R1     | S4:feed.md                                      |
| BF-FED-005 | Sửa và xóa bài của mình                | B-FED-01 | Chỉnh nội dung hoặc xóa hẳn bài                                             | R1     | S4:feed.md                                      |
| BF-PTN-001 | Thiết lập vị trí nhà và lịch rảnh      | B-PTN-01 | Lưu điểm nhà đã làm tròn (GPS hoặc quận) và khung giờ rảnh theo thứ         | R1     | S3:migrations/20261128000900_partners.sql       |
| BF-PTN-002 | Tìm bạn chơi                           | B-PTN-01 | Tìm người gần mình theo khoảng cách, trình độ, phong cách, giờ rảnh         | R1     | S1#§2, S5 flow 4a                               |
| BF-PTN-003 | Gửi lời mời chơi                       | B-PTN-01 | Mời một người chơi, có ghi chú ngắn                                         | R1     | S5 flow 4b                                      |
| BF-PTN-004 | Phản hồi lời mời chơi                  | B-PTN-01 | Chấp nhận, từ chối hoặc hủy lời mời                                         | R1     | S5 flow 4c                                      |
| BF-PTN-005 | Bật hoặc tắt khả năng bị tìm thấy      | B-PTN-01 | Ẩn mình khỏi kết quả tìm bạn                                                | R1     | S3:migrations/20261128000900_partners.sql       |
| BF-CLB-001 | Tạo CLB                                | B-CLB-01 | Lập CLB với chính sách vào công khai hoặc cần duyệt                         | R1     | S3:migrations/20261128001000_clubs_sessions.sql |
| BF-CLB-002 | Tham gia và rời CLB                    | B-CLB-01 | Vào CLB hoặc gửi yêu cầu chờ duyệt; rời hoặc rút yêu cầu                    | R1     | như trên                                        |
| BF-CLB-003 | Quản lý thành viên và vai trò CLB      | B-CLB-01 | Duyệt yêu cầu, thăng/hạ quản trị, chuyển chủ, xóa thành viên                | R1     | như trên                                        |
| BF-CLB-004 | Tạo và quản lý buổi chơi               | B-CLB-01 | Lập buổi chơi (của CLB hoặc độc lập), sửa, hủy                              | R1     | như trên                                        |
| BF-CLB-005 | Tham gia buổi chơi và hàng chờ         | B-CLB-01 | Giữ chỗ, vào hàng chờ khi đầy, rời, tự thăng hàng chờ                       | R1     | như trên                                        |
| BF-CLB-006 | Chia chi phí buổi chơi                 | B-CLB-01 | Hiển thị phần phải trả mỗi người                                            | R1     | như trên                                        |
| BF-CLB-007 | Nhắc lịch buổi chơi                    | B-CLB-01 | Gửi thông báo trước giờ chơi                                                | R1     | như trên                                        |
| BF-CLB-008 | Ghi kết quả trận                       | B-CLB-01 | Người chơi trong buổi ghi tỉ số từng ván                                    | R1     | như trên                                        |
| BF-CLB-009 | Xác nhận hoặc phản đối kết quả         | B-CLB-01 | Đối thủ xác nhận hoặc phản đối kết quả đã ghi                               | R1     | như trên                                        |
| BF-CHT-001 | Nhắn tin 1-1                           | B-CHT-01 | Gửi văn bản và ảnh cho một người, nhận theo thời gian thực                  | R1     | S4:chat.md                                      |
| BF-CHT-002 | Theo dõi trạng thái đọc                | B-CHT-01 | Số tin chưa đọc, vị trí đã đọc của đối phương                               | R1     | S4:chat.md                                      |
| BF-CHT-003 | Gửi tin khi mất mạng                   | B-CHT-01 | Hàng đợi tin nhắn, gửi lại khi có mạng, không đảo thứ tự                    | R1     | S4:chat.md                                      |
| BF-CHT-004 | Chặn và báo cáo từ hội thoại           | B-CHT-01 | Chặn hoặc báo cáo ngay trong chat                                           | R1     | S4:chat.md                                      |
| BF-CHT-005 | Lưu trữ và xóa tin cũ                  | B-CHT-01 | Giữ tin 365 ngày trừ hội thoại đang bị báo cáo                              | R1     | S4:chat.md#Retention                            |
| BF-CRT-001 | Duyệt sân trên bản đồ và danh sách     | B-CRT-01 | Xem sân theo bản đồ, lọc tỉnh, quận, giá, đang mở cửa, tên                  | R1     | S4:court-map.md                                 |
| BF-CRT-002 | Xem chi tiết sân và liên hệ            | B-CRT-01 | Địa chỉ, giá, giờ mở cửa, gọi điện, Zalo                                    | R1     | S4:court-map.md                                 |
| BF-CRT-003 | Đánh giá sân                           | B-CRT-01 | Chấm sao, viết nhận xét, tối đa 3 ảnh; sửa và xóa của mình                  | R1     | S4:court-map.md                                 |
| BF-CRT-004 | Đề xuất sân mới                        | B-CRT-01 | Người chơi gửi thông tin sân chưa có                                        | R1     | S4:court-map.md                                 |
| BF-CRT-005 | Quản trị dữ liệu sân                   | B-CRT-01 | Admin thêm, sửa, xuất bản sân; duyệt đề xuất                                | R1     | S4:court-map.md, S2#§4 ITA-25                   |
| BF-TRN-001 | Tạo và quản lý giải đấu                | B-TRN-01 | Lập giải đơn, đôi, đôi nam nữ; mở đăng ký; sửa; hủy                         | R2     | S4:tournaments.md                               |
| BF-TRN-002 | Đăng ký giải                           | B-TRN-01 | Đăng ký cá nhân hoặc theo cặp (mời đồng đội), rút lui                       | R2     | như trên                                        |
| BF-TRN-003 | Duyệt đăng ký                          | B-TRN-01 | Người tổ chức duyệt hoặc từ chối                                            | R2     | như trên                                        |
| BF-TRN-004 | Sinh bảng đấu và bắt đầu giải          | B-TRN-01 | Chia bảng vòng tròn rồi loại trực tiếp, hoặc loại trực tiếp                 | R2     | như trên                                        |
| BF-TRN-005 | Nhập điểm trận giải                    | B-TRN-01 | Một bên nhập tỉ số, bên kia xác nhận hoặc phản đối                          | R2     | như trên                                        |
| BF-TRN-006 | Giải quyết tranh chấp điểm             | B-TRN-01 | Người tổ chức chốt điểm cuối                                                | R2     | như trên                                        |
| BF-TRN-007 | Xem kết quả và nhà vô địch             | B-TRN-01 | Bảng đấu, bảng xếp hạng vòng bảng, nhà vô địch                              | R2     | như trên                                        |
| BF-TRN-008 | Tính rating Glicko-2                   | B-TRN-01 | Cập nhật rating từ trận đã xác nhận, đơn và đôi tách riêng                  | R2     | S3:migrations/20261128001300_ratings.sql        |
| BF-TRN-009 | Xem bảng xếp hạng                      | B-TRN-01 | Bảng xếp hạng theo thành phố, nhóm trình độ, đơn hoặc đôi                   | R2     | S3:apps/web/app/rankings                        |
| BF-TRN-010 | Hiển thị rating trên hồ sơ             | B-TRN-01 | Rating, hạng, lịch sử và trận gần đây trên hồ sơ                            | R2     | S3:migrations/20261128001300_ratings.sql        |
| BF-BKG-001 | Xem lịch trống và giá của sân          | B-BKG-01 | Slot theo giờ và giá do chủ sân công bố                                     | R3     | S2#§4 R3-BOOK                                   |
| BF-BKG-002 | Đặt sân                                | B-BKG-01 | Giữ chỗ rồi xác nhận đặt; không đặt trùng                                   | R3     | như trên                                        |
| BF-BKG-003 | Hủy đặt sân                            | B-BKG-01 | Người đặt hủy trong điều kiện cho phép                                      | R3     | như trên                                        |
| BF-BKG-004 | Quản lý lịch sân của chủ sân           | B-BKG-01 | Chủ sân công bố slot, giá, xem đặt chỗ                                      | R3     | như trên                                        |
| BF-BKG-005 | Thanh toán tại sân hoặc VietQR         | B-BKG-01 | Chọn trả tại sân hoặc chuyển khoản thẳng tài khoản sân                      | R3     | S1#§3 phương án dự phòng, S2#§4                 |
| BF-BKG-006 | Thanh toán online (mock)               | B-BKG-01 | Trả cọc hoặc toàn bộ qua trang checkout sandbox, webhook idempotent         | R3     | S2#§2, S2#§4 R3-PAY                             |
| BF-BKG-007 | Hoàn tiền khi hủy                      | B-BKG-01 | Hoàn tiền mock theo chính sách hủy                                          | R3     | S2#§4 R3-PAY                                    |
| BF-BKG-008 | Đối soát thanh toán                    | B-BKG-01 | Chủ sân và admin xem đối soát                                               | R3     | S2#§4 R3-PAY                                    |

Tổng: 61 BF (PLT 9, PRO 5, FED 5, PTN 5, CLB 9, CHT 5, CRT 5, TRN 10, BKG 8).

## 3. Phân tích vấn đề

| Mã       | Vấn đề hiện trạng                              | Ảnh hưởng                       | Hướng To-Be                                       | BF liên quan                       | Nguồn                           |
| -------- | ---------------------------------------------- | ------------------------------- | ------------------------------------------------- | ---------------------------------- | ------------------------------- |
| K-PTN-01 | Tìm bạn đánh qua nhóm Zalo và Facebook rời rạc | Khó đúng trình độ, khu vực, giờ | Tìm theo khoảng cách, trình độ, lịch rảnh         | BF-PTN-002, BF-PTN-001             | S1#§2                           |
| K-CRT-01 | Không biết sân gần, giá, chất lượng            | Mất thời gian chọn sân          | Bản đồ, bộ lọc, đánh giá                          | BF-CRT-001 đến BF-CRT-003          | S1#§2                           |
| K-CLB-01 | Đếm người, chia tiền, nhắc lịch làm thủ công   | Thiếu người, tranh cãi chi phí  | Buổi chơi có hàng chờ, chia chi phí, nhắc lịch    | BF-CLB-004 đến BF-CLB-007          | S1#§2                           |
| K-FED-01 | Chưa có nơi riêng cho cộng đồng cầu lông       | Cộng đồng phân tán              | Bảng tin, hồ sơ, theo dõi                         | BF-FED-001, BF-PRO-004             | S1#§2                           |
| K-TRN-01 | Kết quả trận không được ghi nhận có kiểm chứng | Không có thước đo trình độ      | Kết quả có xác nhận của đối thủ, rating, xếp hạng | BF-CLB-008, BF-CLB-009, BF-TRN-008 | S1#§3 lý do thứ tự `[INFERRED]` |

## Lịch sử

- 2026-11-28: tạo file (ITA-65).
