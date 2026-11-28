---
type: qna
title: "Q&A với Ban: Badminton Social Network (đợt 1)"
status: answered
updated: 2026-11-29
sources:
  [
    ../../00-request/repo-pointer.md#S1,
    ../../00-request/repo-pointer.md#S2,
    ../../00-request/repo-pointer.md#S3,
    ../../00-request/repo-pointer.md#S5,
  ]
---

# Q&A với Ban

> Log câu hỏi cho Ban (owner). Không chặn công việc: mỗi câu có phương án tạm và giả định `A-xxx` đã ghi. Cột "Gửi Ban" ✅ là câu nên hỏi trước.

## Quy ước

- ID toàn cục `Q-xxx`. Nhóm: `business`, `system`, `design`, `cross`. Mã domain ghi ở tiêu đề để lọc.
- Trạng thái: `⏳ open`, `💬 waiting`, `✅ answered`, `🔒 closed`, `→ D-xxx`.

## Danh sách câu hỏi

### Q-001 · `business` · BKG · ✅ answered · tạo 2026-11-28 · gửi Ban: ✅

- **Chủ đề:** Đặt sân: thời gian giữ chỗ, hạn hủy và mức phạt
- **Hiện trạng:** R3 chưa xây; tech plan chỉ nêu luồng giữ chỗ, xác nhận, hủy.
- **Vấn đề cần xác nhận:** Thời gian giữ chỗ bao lâu? Hủy miễn phí đến khi nào? Có phạt khi hủy muộn hoặc vắng mặt không?
- **Phương án:**
  - (A) Giữ chỗ 10 phút; hủy miễn phí đến 24 giờ trước giờ chơi; hủy muộn mất cọc. _(phương án chốt, A-004)_
  - (B) Do từng chủ sân đặt chính sách riêng.
- **Nguồn tham khảo:** S2#§4 R3-BOOK
- **Trả lời của Ban:** Ban chấp nhận phương án đề xuất (2026-11-29).
- **Liên quan:** A-004, BR-BKG-002, REQ-F-054, REQ-F-055

### Q-002 · `business` · BKG · ✅ answered · tạo 2026-11-28 · gửi Ban: ✅

- **Chủ đề:** Thanh toán: tỉ lệ cọc, hoàn tiền, và ai nhận tiền
- **Hiện trạng:** Strategy ưu tiên tiền về tài khoản sân; chưa có số liệu cọc và quy tắc hoàn.
- **Vấn đề cần xác nhận:** Cọc bao nhiêu phần trăm? Hoàn tiền toàn phần hay một phần khi hủy? Có cho trả toàn bộ trước không?
- **Phương án:**
  - (A) Cọc 30% hoặc trả toàn bộ, người chơi chọn; hoàn theo mốc thời gian hủy. _(phương án chốt, A-004)_
  - (B) Chỉ trả tại sân hoặc VietQR, không online ở R3 (phương án dự phòng).
- **Nguồn tham khảo:** S1#§3, S2#§2
- **Trả lời của Ban:** Ban chấp nhận phương án đề xuất (2026-11-29).
- **Liên quan:** A-004, A-007, BR-BKG-003, REQ-F-058, REQ-F-059

### Q-003 · `system` · cross · ✅ answered · tạo 2026-11-28 · gửi Ban: ✅

- **Chủ đề:** Mobile có cần ngang web về tạo CLB, buổi chơi, ghi kết quả, tạo giải đấu?
- **Hiện trạng:** QC ghi nhận mobile chỉ xem, tham gia, xác nhận; tạo và quản trị chỉ có web.
- **Vấn đề cần xác nhận:** Phase 1 chấp nhận khoảng cách này hay cần bổ sung trên mobile?
- **Phương án:**
  - (A) Chấp nhận ở phase 1, web đủ cho test local. _(phương án chốt, A-002)_
  - (B) Bổ sung tạo buổi chơi và ghi kết quả trên mobile.
  - (C) Ngang web hoàn toàn.
- **Nguồn tham khảo:** S5#O1
- **Trả lời của Ban:** Ban chấp nhận phương án đề xuất (2026-11-29).
- **Liên quan:** A-002, REQ-F-024, REQ-F-027, REQ-F-031, REQ-F-043

### Q-004 · `business` · TRN · ✅ answered · tạo 2026-11-28 · gửi Ban:

- **Chủ đề:** Giải đôi nam nữ có kiểm tra giới tính không?
- **Hiện trạng:** Hồ sơ chưa có trường giới tính nên không kiểm tra được.
- **Vấn đề cần xác nhận:** Cần thêm trường giới tính vào hồ sơ không?
- **Phương án:**
  - (A) Không kiểm tra, người tổ chức tự quản lý. _(phương án chốt, A-006)_
  - (B) Thêm trường giới tính tùy chọn và kiểm tra khi đăng ký.
- **Nguồn tham khảo:** S4:tournaments.md#Limitations
- **Trả lời của Ban:** Ban chấp nhận phương án đề xuất (2026-11-29).
- **Liên quan:** A-006, BR-TRN-001

### Q-005 · `business` · PRO · ✅ answered · tạo 2026-11-28 · gửi Ban: ✅

- **Chủ đề:** Ý nghĩa của từng mức trình độ 1 đến 7
- **Hiện trạng:** Code dùng thang 1 đến 7 nhưng không có mô tả nào cho người dùng.
- **Vấn đề cần xác nhận:** Mô tả từng mức (ví dụ mức 1: mới chơi; mức 4: trung bình; mức 7: thi đấu) để người dùng tự đánh giá đúng?
- **Phương án:**
  - (A) Dùng ba nhóm 1-2 người mới, 3-4 trung bình, 5-7 nâng cao, chưa mô tả chi tiết từng mức. _(phương án chốt, A-001)_
  - (B) Ban cung cấp bảng mô tả bảy mức để đưa vào giao diện song ngữ.
- **Nguồn tham khảo:** S3:migrations/20261128000700_player_profile.sql
- **Trả lời của Ban:** Ban chấp nhận phương án đề xuất (2026-11-29).
- **Liên quan:** A-001, BR-PRO-001, REQ-F-011

### Q-006 · `business` · BKG · ✅ answered · tạo 2026-11-28 · gửi Ban:

- **Chủ đề:** Mô hình chủ sân: ai là chủ sân, cấp quyền thế nào, một sân có nhiều chủ không?
- **Hiện trạng:** Chỉ có tài khoản dự trữ `owner@test.local`.
- **Vấn đề cần xác nhận:** Chủ sân tự đăng ký hay admin cấp? Một tài khoản quản lý nhiều sân được không?
- **Phương án:**
  - (A) Admin cấp vai trò chủ sân; một tài khoản quản lý nhiều sân; một sân có nhiều chủ. _(phương án chốt, A-005)_
- **Nguồn tham khảo:** S4:README.md
- **Trả lời của Ban:** Ban chấp nhận phương án đề xuất (2026-11-29).
- **Liên quan:** A-005, REQ-F-056

### Q-007 · `system` · CHT · ✅ answered · tạo 2026-11-28 · gửi Ban:

- **Chủ đề:** Tác vụ nền dọn ảnh tin nhắn đã hết hạn lưu trữ
- **Hiện trạng:** `docs/chat.md` ghi gap: hàng đợi `chat_media_purge_queue` chưa có tác vụ xử lý.
- **Vấn đề cần xác nhận:** Có cần làm trước khi ra công khai không? Ảnh cũ nằm trong kho lưu trữ nhưng không truy cập được từ app.
- **Phương án:**
  - (A) Làm trước khi ra công khai, không cần ở phase local. _(phương án chốt, A-009)_
- **Nguồn tham khảo:** S4:chat.md#Retention
- **Trả lời của Ban:** Ban chấp nhận phương án đề xuất (2026-11-29).
- **Liên quan:** A-009, BR-CHT-002, REQ-F-037

### Q-008 · `business` · cross · ✅ answered · tạo 2026-11-28 · gửi Ban:

- **Chủ đề:** Chốt chỉ số thành công cho phase local và công khai
- **Hiện trạng:** KPI strategy là cho 90 ngày sau R1 công khai; phase local không đo được.
- **Vấn đề cần xác nhận:** Ban muốn tiêu chí nghiệm thu phase local chỉ gồm danh sách luồng QC đã test, hay thêm ngưỡng nào khác?
- **Phương án:**
  - (A) Chỉ dùng tiêu chí hoàn thành của tech plan (QC test luồng chính, README chạy được). _(phương án chốt, A-010)_
- **Nguồn tham khảo:** S1#§4, S2#§1
- **Trả lời của Ban:** Ban chấp nhận phương án đề xuất (2026-11-29).
- **Liên quan:** A-010

### Q-009 · `system` · PLT · ✅ answered · tạo 2026-11-28 · gửi Ban:

- **Chủ đề:** Thông báo đẩy có cần khi ra công khai không?
- **Hiện trạng:** Phase local loại push; thông báo trong app là đủ.
- **Vấn đề cần xác nhận:** Khi ra công khai có cần push (FCM, APNs) không?
- **Phương án:**
  - (A) Quyết sau, ngoài phase này. _(phương án chốt, A-011)_
- **Nguồn tham khảo:** S2#§2
- **Trả lời của Ban:** Ban chấp nhận phương án đề xuất (2026-11-29). Quyết định push để sau, ngoài phase này.
- **Liên quan:** A-011, REQ-F-004

### Q-010 · `business` · PLT · ✅ answered · tạo 2026-11-28 · gửi Ban: ✅

- **Chủ đề:** Điều khoản, kiểm tra tuổi và bảo vệ dữ liệu cá nhân khi ra công khai
- **Hiện trạng:** Ban hoãn pháp lý; luật sư chưa tham gia.
- **Vấn đề cần xác nhận:** Khi ra công khai cần cổng đồng ý điều khoản, kiểm tra tuổi, OTP SMS không?
- **Phương án:**
  - (A) Quyết sau khi có ý kiến pháp lý. _(phương án chốt, A-003)_
- **Nguồn tham khảo:** S1#§8, S6
- **Trả lời của Ban:** Ban chấp nhận phương án đề xuất (2026-11-29). Nội dung điều khoản, kiểm tra tuổi và bảo vệ dữ liệu cá nhân được quyết sau khi chủ sở hữu rà soát pháp lý (hoãn, không chặn phase 1); A-003 vẫn mở.
- **Liên quan:** A-003

### Q-011 · `system` · cross · ✅ answered · tạo 2026-11-28 · gửi Ban:

- **Chủ đề:** Ngưỡng tải và khả dụng cho bản công khai
- **Hiện trạng:** Phase local chỉ có vài người test; chưa có ngưỡng tải, uptime.
- **Vấn đề cần xác nhận:** Mục tiêu số người dùng đồng thời và uptime khi ra công khai?
- **Phương án:**
  - (A) Chưa đặt ngưỡng; ghi `[TBD]` cho đến khi có kế hoạch hạ tầng công khai. _(phương án chốt, A-013)_
- **Nguồn tham khảo:** S1#§7
- **Trả lời của Ban:** Ban chấp nhận phương án đề xuất (2026-11-29). Chưa đặt ngưỡng; `[TBD]` giữ đến khi có kế hoạch hạ tầng công khai.
- **Liên quan:** A-013, REQ-N-005

### Q-012 · `business` · CRT · ✅ answered · tạo 2026-11-28 · gửi Ban:

- **Chủ đề:** Ai nhập dữ liệu 200 đến 500 sân thật
- **Hiện trạng:** Seed có 68 sân mẫu; strategy cần cộng tác viên nhập sân (hạng mục hoãn).
- **Vấn đề cần xác nhận:** Cần importer CSV cho sân không?
- **Phương án:**
  - (A) Không, admin nhập qua màn quản trị. _(phương án chốt, A-012)_
  - (B) Làm importer CSV.
- **Nguồn tham khảo:** S1#§8, S2#§4 ITA-25
- **Trả lời của Ban:** Ban chấp nhận phương án đề xuất (2026-11-29).
- **Liên quan:** A-012, REQ-F-042

### Q-013 · `business` · TRN · ✅ answered · tạo 2026-11-28 · gửi Ban:

- **Chủ đề:** Giải đấu: hạng ba, bỏ cuộc (walkover), sinh lại bảng, trùng lịch sân
- **Hiện trạng:** Code hiện không có các tính năng này.
- **Vấn đề cần xác nhận:** Có cần hạng ba, xử lý bỏ cuộc, sinh lại bảng và kiểm tra trùng lịch sân không?
- **Phương án:**
  - (A) Không ở phase này (giữ nguyên hạn chế hiện tại). _(phương án chốt, ghi trong BR-TRN-001)_
- **Nguồn tham khảo:** S4:tournaments.md#Limitations
- **Trả lời của Ban:** Ban chấp nhận phương án đề xuất (2026-11-29).
- **Liên quan:** BR-TRN-001, REQ-F-046

### Q-014 · `business` · TRN · ✅ answered · tạo 2026-11-28 · gửi Ban:

- **Chủ đề:** Rating: nghỉ lâu có tăng độ bất định, hiển thị rating đôi theo cặp hay theo người
- **Hiện trạng:** Code tính theo từng người, có tăng RD khi không có trận trong kỳ.
- **Vấn đề cần xác nhận:** Cách hiển thị và có nên giảm hạng khi nghỉ lâu?
- **Phương án:**
  - (A) Giữ nguyên cách tính hiện tại (rating từng người, thể thức tách riêng). _(phương án chốt)_
- **Nguồn tham khảo:** S3:migrations/20261128001300_ratings.sql
- **Trả lời của Ban:** Ban chấp nhận phương án đề xuất (2026-11-29).
- **Liên quan:** BR-TRN-004, REQ-F-050

### Q-015 · `business` · PLT · ✅ answered · tạo 2026-11-28 · gửi Ban:

- **Chủ đề:** Ai kiểm duyệt và thời hạn xử lý báo cáo sau khi ra công khai
- **Hiện trạng:** Mục tiêu 24 giờ nằm trong KPI; chưa có người phụ trách (hạng mục hoãn).
- **Vấn đề cần xác nhận:** Ai chịu trách nhiệm và có cần ca trực?
- **Phương án:**
  - (A) Ban quyết sau; phase local chỉ cần công cụ. _(phương án chốt)_
- **Nguồn tham khảo:** S1#§4, S1#§8
- **Trả lời của Ban:** Ban chấp nhận phương án đề xuất (2026-11-29). Ban quyết người kiểm duyệt sau; phase local chỉ cần công cụ.
- **Liên quan:** REQ-F-007, REQ-N-009

### Q-016 · `business` · FED · ✅ answered · tạo 2026-11-28 · gửi Ban:

- **Chủ đề:** Sắp xếp bảng tin và phạm vi tab "Gần tôi"
- **Hiện trạng:** Hiện tại theo thời gian mới nhất; tab gần dùng tỉnh, không dùng quận hay khoảng cách.
- **Vấn đề cần xác nhận:** Có cần xếp hạng theo độ liên quan hoặc dùng khoảng cách?
- **Phương án:**
  - (A) Giữ theo thời gian và theo tỉnh ở phase này. _(phương án chốt)_
- **Nguồn tham khảo:** S4:feed.md#Feed-query
- **Trả lời của Ban:** Ban chấp nhận phương án đề xuất (2026-11-29).
- **Liên quan:** BR-FED-002, REQ-F-016

## Lịch sử

- 2026-11-28: tạo file (ITA-65), 16 câu hỏi; 5 câu ưu tiên gửi Ban: Q-001, Q-002, Q-003, Q-005, Q-010.
- 2026-11-29: Ban chấp nhận toàn bộ phương án đề xuất Q-001 đến Q-016 (ITA-66). Q-010: nội dung pháp lý quyết sau khi rà soát, không chặn phase 1.
