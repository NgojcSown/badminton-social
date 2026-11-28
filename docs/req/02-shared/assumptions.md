---
type: assumption
title: "Danh mục giả định (Assumptions): Badminton Social Network"
status: draft
updated: 2026-11-29
sources:
  [
    ../00-request/repo-pointer.md#S1,
    ../00-request/repo-pointer.md#S2,
    ../00-request/repo-pointer.md#S3,
    ../00-request/repo-pointer.md#S6,
  ]
---

# Assumptions

> Giả định tạm thời khi nguồn im lặng và Ban chưa trả lời. Mặc định ghi ở đây được dùng để đi tiếp, không chặn công việc. Mỗi giả định trọng yếu có `Q-xxx` trong [qna.md](../01-wip/qna/qna.md).

## Luật zone

- Mọi skill được thêm khối `A-xxx ⏳`; chỉ skill assumption được chốt hoặc đóng.
- Giả định phải kiểm được đúng sai khi Ban trả lời.

## Danh sách giả định

### A-001 · ✅ đã chốt · trọng yếu (đụng REQ) · tạo 2026-11-28 · chốt 2026-11-29

- **Giả định:** Trình độ 1 đến 7 là thang tự khai; chưa có mô tả ý nghĩa từng mức. Mức 1-2 là người mới, 3-4 trung bình, 5-7 nâng cao khi xếp hạng.
- **Vì sao phải giả định:** Code dùng thang 1 đến 7 và nhóm xếp hạng này nhưng không nguồn nào mô tả từng mức.
- **Nguồn/neo:** S3:migrations/20261128000700_player_profile.sql, S3:packages/core/src/ratings.ts
- **Câu hỏi liên quan:** Q-005
- **Chốt:** Ban chấp nhận phương án đề xuất (2026-11-29), đóng bởi Q-005.
- **Người:** BA

### A-002 · ✅ đã chốt · trọng yếu (đụng REQ, SCR) · tạo 2026-11-28 · chốt 2026-11-29

- **Giả định:** Mobile không cần có chức năng tạo CLB, tạo buổi chơi, ghi kết quả, tạo giải đấu, màn quản trị trong phase 1; các chức năng này chỉ có trên web. Mobile có xem, tham gia, xác nhận.
- **Vì sao phải giả định:** QC ghi nhận lệch parity (O1) và chưa có quyết định của Ban.
- **Nguồn/neo:** S5#O1, S4:tournaments.md#Limitations
- **Câu hỏi liên quan:** Q-003
- **Chốt:** Ban chấp nhận phương án đề xuất (2026-11-29), đóng bởi Q-003.
- **Người:** BA

### A-003 · ⏳ chờ khách · trọng yếu (đụng REQ) · tạo 2026-11-28

- **Giả định:** Đối tượng chính là người dùng cá nhân đã đủ tuổi dùng mạng xã hội; không cần cổng kiểm tra tuổi hay đồng ý điều khoản ở phase local.
- **Vì sao phải giả định:** Ban đã loại đồng ý điều khoản và kiểm tra tuổi khỏi phase này; luật sẽ quyết lại khi ra công khai.
- **Nguồn/neo:** S2#§0, S6
- **Câu hỏi liên quan:** Q-010
- **Còn mở vì:** Q-010 đã được Ban chấp nhận (2026-11-29) nhưng nội dung quyết định phụ thuộc rà soát pháp lý của chủ sở hữu (hoãn, không chặn phase 1).
- **Người:** BA

### A-004 · ✅ đã chốt · trọng yếu (đụng REQ) · tạo 2026-11-28 · chốt 2026-11-29

- **Giả định:** Tham số đặt sân chọn mặc định: giữ chỗ 10 phút; hủy miễn phí đến 24 giờ trước giờ chơi; cọc 30% khi chọn thanh toán online.
- **Vì sao phải giả định:** Strategy và tech plan chỉ nêu luồng, chưa có số.
- **Nguồn/neo:** S2#§4 R3-BOOK, R3-PAY
- **Câu hỏi liên quan:** Q-001, Q-002
- **Chốt:** Ban chấp nhận phương án đề xuất (2026-11-29), đóng bởi Q-001, Q-002.
- **Người:** BA

### A-005 · ✅ đã chốt · trọng yếu (đụng REQ) · tạo 2026-11-28 · chốt 2026-11-29

- **Giả định:** Chủ sân có tài khoản người dùng thường kèm vai trò chủ sân do admin cấp; mỗi sân có một hoặc nhiều chủ sân quản lý lịch.
- **Vì sao phải giả định:** Có tài khoản dự trữ `owner@test.local` nhưng chưa có mô hình.
- **Nguồn/neo:** S4:README.md (bảng test accounts)
- **Câu hỏi liên quan:** Q-006
- **Chốt:** Ban chấp nhận phương án đề xuất (2026-11-29), đóng bởi Q-006.
- **Người:** BA

### A-006 · ✅ đã chốt · không trọng yếu · tạo 2026-11-28 · chốt 2026-11-29

- **Giả định:** Giải đôi nam nữ không cần kiểm tra giới tính ở phase 1.
- **Vì sao phải giả định:** Hồ sơ chưa có trường giới tính.
- **Nguồn/neo:** S4:tournaments.md#Limitations
- **Câu hỏi liên quan:** Q-004
- **Chốt:** Ban chấp nhận phương án đề xuất (2026-11-29), đóng bởi Q-004.
- **Người:** BA

### A-007 · ✅ đã chốt · trọng yếu (đụng REQ, rủi ro) · tạo 2026-11-28 · chốt 2026-11-29

- **Giả định:** Nền tảng không thu hộ tiền sân; tiền về tài khoản sân. Phase local chỉ mock.
- **Vì sao phải giả định:** Rủi ro bị coi là trung gian thanh toán.
- **Nguồn/neo:** S1#§9 rủi ro 7, S2#§2
- **Câu hỏi liên quan:** Q-002
- **Chốt:** Ban chấp nhận phương án đề xuất (2026-11-29), đóng bởi Q-002.
- **Người:** BA

### A-008 · ⏳ chờ khách · không trọng yếu · tạo 2026-11-28

- **Giả định:** Chat chỉ hỗ trợ văn bản và ảnh; không video, không chat nhóm.
- **Vì sao phải giả định:** Strategy loại chat nhóm và video khỏi phạm vi.
- **Nguồn/neo:** S1#§3
- **Câu hỏi liên quan:** (chưa cần hỏi, đã nằm trong ngoài phạm vi)
- **Người:** BA

### A-009 · ✅ đã chốt · không trọng yếu · tạo 2026-11-28 · chốt 2026-11-29

- **Giả định:** Phần ảnh tin nhắn đã hết hạn lưu trữ cần được dọn khỏi kho lưu trữ bằng một tác vụ nền; hiện chưa có, ảnh cũ vẫn nằm trong bucket nhưng không truy cập được từ app.
- **Vì sao phải giả định:** Gap do docs/chat.md ghi nhận.
- **Nguồn/neo:** S4:chat.md#Retention
- **Câu hỏi liên quan:** Q-007
- **Chốt:** Ban chấp nhận phương án đề xuất (2026-11-29), đóng bởi Q-007.
- **Người:** BA

### A-010 · ✅ đã chốt · trọng yếu (đụng KPI) · tạo 2026-11-28 · chốt 2026-11-29

- **Giả định:** KPI công khai (2.000 đăng ký, 500 MAU, 300 buổi chơi, retention tuần 4 từ 25%) là mục tiêu tham chiếu sau khi ra công khai, không phải tiêu chí nghiệm thu phase local.
- **Vì sao phải giả định:** Phase local không có người dùng thật.
- **Nguồn/neo:** S1#§4, S6
- **Câu hỏi liên quan:** Q-008
- **Chốt:** Ban chấp nhận phương án đề xuất (2026-11-29), đóng bởi Q-008.
- **Người:** BA

### A-011 · ✅ đã chốt · không trọng yếu · tạo 2026-11-28 · chốt 2026-11-29

- **Giả định:** Danh sách thông báo trong app thay thế hoàn toàn thông báo đẩy ở phase local.
- **Vì sao phải giả định:** Ban loại push khỏi phạm vi.
- **Nguồn/neo:** S2#§2
- **Câu hỏi liên quan:** Q-009
- **Chốt:** Ban chấp nhận phương án đề xuất (2026-11-29), đóng bởi Q-009.
- **Người:** BA

### A-012 · ✅ đã chốt · không trọng yếu · tạo 2026-11-28 · chốt 2026-11-29

- **Giả định:** Dữ liệu sân do admin nhập và seed; người chơi bổ sung bằng đề xuất. Không có importer CSV.
- **Vì sao phải giả định:** Importer chuyển thành tùy chọn.
- **Nguồn/neo:** S2#§0, S2#§4 ITA-25
- **Câu hỏi liên quan:** Q-012
- **Chốt:** Ban chấp nhận phương án đề xuất (2026-11-29), đóng bởi Q-012.
- **Người:** BA

### A-013 · ✅ đã chốt · không trọng yếu · tạo 2026-11-28 · chốt 2026-11-29

- **Giả định:** Số lượng người dùng đồng thời ở phase local rất nhỏ (một đến vài người test), nên NFR về tải không đo ở quy mô công khai.
- **Vì sao phải giả định:** Phase local chạy trên một máy.
- **Nguồn/neo:** S2#§1
- **Câu hỏi liên quan:** Q-011
- **Chốt:** Ban chấp nhận phương án đề xuất (2026-11-29), đóng bởi Q-011.
- **Người:** BA

### A-014 · ⏳ chờ khách · không trọng yếu · tạo 2026-11-28

- **Giả định:** Giờ nghiệp vụ tính theo múi giờ Asia/Ho_Chi_Minh; tiền tệ chỉ VND.
- **Vì sao phải giả định:** Định dạng đã đặt trong code.
- **Nguồn/neo:** S4:README.md#Adding-translations
- **Câu hỏi liên quan:** (chưa cần hỏi)
- **Người:** BA

## Lịch sử

- 2026-11-28: tạo file (ITA-65), 14 giả định.
- 2026-11-29: chốt 11 giả định (A-001, 002, 004, 005, 006, 007, 009, 010, 011, 012, 013) theo câu trả lời của Ban (ITA-66). Giữ mở: A-003 (chờ rà soát pháp lý); A-008, A-014 chưa có câu hỏi.
