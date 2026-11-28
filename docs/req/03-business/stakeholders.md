---
type: stakeholder
title: "Bên liên quan phía nghiệp vụ (Business stakeholders): Badminton Social Network"
status: draft
updated: 2026-11-28
sources:
  [
    ../00-request/repo-pointer.md#S1,
    ../00-request/repo-pointer.md#S3,
    ../00-request/repo-pointer.md#S6,
  ]
---

# Stakeholders

> Bên liên quan là người phía nghiệp vụ. Đội làm dự án (CEO, CTO, Engineer, QC, QA, BA) không phải stakeholder. Persona rút gọn; phần suy ra đánh dấu `[INFERRED]`.

## 1. Danh sách

### SH-01 · Người chơi phong trào (player)

- **Bối cảnh:** chơi cầu lông đều đặn mỗi tuần, trình độ mới đến trung bình, ở Hà Nội hoặc TP.HCM. `sources:` S1#§2
- **Mục tiêu:** tìm người chơi đúng trình độ, khu vực, giờ; biết sân gần, giá, chất lượng.
- **Khó khăn hiện tại:** dựa vào nhóm Zalo và Facebook rời rạc; khó biết sân nào tốt.
- **Việc chính:** hoàn thiện hồ sơ, xem bảng tin, tìm bạn, gửi lời mời, vào buổi chơi, nhắn tin, đánh giá sân.
- **Kỳ vọng ở hệ thống:** "Mở app là tìm được người chơi cùng trình độ gần bạn và một buổi chơi để tham gia." `sources:` S1#§2
- **Ảnh hưởng / quan tâm:** trung / cao (người dùng chính, quyết định thành bại của mạng xã hội).

### SH-02 · Chủ CLB / người tổ chức buổi chơi (club owner, host)

- **Bối cảnh:** quản lý nhóm chơi cố định, tổ chức buổi chơi. `sources:` S1#§2, S4:README.md (6 CLB seed)
- **Mục tiêu:** đủ người mỗi buổi, thu chi minh bạch, ít việc thủ công.
- **Khó khăn hiện tại:** đếm người, chia tiền, nhắc lịch làm thủ công.
- **Việc chính:** tạo CLB, duyệt thành viên, tạo buổi chơi, xử lý hàng chờ, ghi kết quả.
- **Kỳ vọng ở hệ thống:** số chỗ không bị vượt, chia tiền tự động, nhắc lịch tự động.
- **Ảnh hưởng / quan tâm:** trung / cao.

### SH-03 · Người tổ chức giải đấu (tournament organiser)

- **Bối cảnh:** CLB hoặc cá nhân mở giải nội bộ hoặc mở rộng. `sources:` S4:tournaments.md
- **Mục tiêu:** chia bảng, lên lịch, ghi điểm đúng, xử lý tranh chấp.
- **Khó khăn hiện tại:** lập bảng đấu và ghi kết quả bằng tay `[INFERRED]`.
- **Việc chính:** tạo giải, duyệt đăng ký, sinh bảng, giải quyết tranh chấp điểm.
- **Kỳ vọng ở hệ thống:** bảng đấu tự sinh theo seed, điểm có xác nhận của đối thủ.
- **Ảnh hưởng / quan tâm:** trung / trung.

### SH-04 · Chủ sân / đơn vị vận hành sân (court owner)

- **Bối cảnh:** sân cầu lông cho thuê theo giờ; đối tác của R3. `sources:` S1#§3, S1#§9 rủi ro 3
- **Mục tiêu:** lấp lịch trống, nhận tiền trực tiếp, không bị đặt trùng.
- **Khó khăn hiện tại:** quản lý lịch bằng điện thoại và sổ `[INFERRED]`.
- **Việc chính:** công bố slot và giá, xác nhận đặt, đối soát thanh toán.
- **Kỳ vọng ở hệ thống:** không trùng lịch; tiền về tài khoản sân (nền tảng không thu hộ).
- **Ảnh hưởng / quan tâm:** thấp / cao. Hiện chỉ có tài khoản dự trữ `owner@test.local`. `sources:` S4:README.md

### SH-05 · Người kiểm duyệt / quản trị nội dung (moderator, admin)

- **Bối cảnh:** xử lý báo cáo, ẩn nội dung, cảnh cáo, cấm tài khoản, nhập dữ liệu sân. `sources:` S4:safety.md
- **Mục tiêu:** báo cáo vi phạm xử lý trong 24 giờ sau khi ra mắt công khai. `sources:` S1#§4
- **Khó khăn hiện tại:** chưa có người phụ trách vận hành (hạng mục Ban đã hoãn). `sources:` S6
- **Việc chính:** xử lý hàng đợi báo cáo, duyệt đề xuất sân, chỉnh sửa sân.
- **Kỳ vọng ở hệ thống:** hàng đợi rõ, mọi hành động có nhật ký.
- **Ảnh hưởng / quan tâm:** trung / cao.

### SH-06 · Ban (owner của dự án)

- **Bối cảnh:** người ra quyết định phạm vi, ngân sách, lịch. `sources:` S6
- **Mục tiêu:** có app chạy local đủ 8 tính năng để tự test trước khi xin giấy phép và ra mắt công khai.
- **Khó khăn hiện tại:** ngân sách hạ tầng dưới 100 USD/tháng, không chi tiền thật trong phase này.
- **Việc chính:** duyệt strategy, trả lời câu hỏi, test local, quyết các hạng mục hoãn.
- **Kỳ vọng ở hệ thống:** README chạy được bằng vài lệnh, có tài khoản test.
- **Ảnh hưởng / quan tâm:** cao / cao.

### SH-07 · Cơ quan quản lý và đối tác bên ngoài (regulator, store, merchant)

- **Bối cảnh:** cơ quan cấp phép mạng xã hội (Nghị định 147/2024), Apple App Store, Google Play, cổng thanh toán (PayOS, VNPay, MoMo). `sources:` S1#§8, S6 (hạng mục hoãn)
- **Mục tiêu:** `[TBD]`, ngoài phạm vi phase 1.
- **Khó khăn hiện tại:** pháp nhân, tài khoản và hợp đồng chưa có; Ban đã hoãn.
- **Việc chính:** không có trong phase 1.
- **Kỳ vọng ở hệ thống:** quy định về dữ liệu cá nhân, kiểm duyệt nội dung, mô hình thanh toán (nền tảng không là trung gian thanh toán). `[INFERRED]` từ S1#§9
- **Ảnh hưởng / quan tâm:** cao / thấp ở phase 1 (chặn ra mắt công khai, không chặn bản local).

## Lịch sử

- 2026-11-28: tạo file (ITA-65).
