---
type: traceability-report
title: "Báo cáo truy vết BF, REQ-F, SCR, test và task: Badminton Social Network"
status: done
updated: 2026-11-28
sources:
  [
    ../../03-business/functions.md,
    ../../03-business/business-rules.md,
    ../../04-system/srs.md,
    ../../01-wip/qna/qna.md,
    ../../02-shared/assumptions.md,
  ]
---

# Truy vết (req-traceability pass)

> Báo cáo một lần (read-only đối với tài liệu nguồn), chạy bằng một script đọc các file ở `docs/req/`. Phạm vi: BF đến REQ-F đến SCR, BR, test và task. Vì chưa có `05-design/`, các cạnh DSN chưa áp dụng.

## 1. Kết quả kiểm tra

| Kiểm tra                                                                          | Kết quả                                                                                                                               |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Số lượng                                                                          | BF 61, BR 38, REQ-F 60, REQ-N 15, SCR 27, Q 16, A 14                                                                                  |
| Mỗi BF có ít nhất một REQ-F                                                       | Đạt: 61 trên 61                                                                                                                       |
| Mọi con trỏ `functions.md#BF-*` và `business-rules.md#BR-*` trong SRS đều tồn tại | Đạt                                                                                                                                   |
| Mọi BR được ít nhất một REQ-F dùng                                                | Đạt: 38 trên 38                                                                                                                       |
| Mọi `REQ-F`, `REQ-N`, `Q-`, `A-`, `BR-` được nhắc ở các file khác đều tồn tại     | Đạt: 0 con trỏ treo                                                                                                                   |
| Mỗi REQ-F xuất hiện ở ít nhất một SCR                                             | Đạt: 60 trên 60 (REQ-F-008 và REQ-F-050 qua SCR-21 và SCR-20)                                                                         |
| Mỗi REQ-F có tiêu chí nghiệm thu                                                  | Đạt: 60 trên 60                                                                                                                       |
| REQ-F thuộc domain đã có test                                                     | 52 trên 60 (kiểm tra ở cấp domain, chưa ánh xạ từng tiêu chí nghiệm thu tới từng test); 8 REQ-F của BKG (R3) chưa có test vì chưa xây |

## 2. Khoảng trống và lưu ý

- **BKG (R3):** 8 BF, 8 REQ-F (REQ-F-053 đến REQ-F-060), 4 SCR (SCR-24 đến SCR-27) chưa xây, chưa có test và chưa có task. Đây là đúng kế hoạch (R3 sau R2), không phải lỗi truy vết.
- **Mobile:** test tự động của mobile không có (QC dùng Maestro và kiểm tra thủ công ở `docs/qa/`). REQ-F gắn nhãn Web và Mobile trong SCR chỉ có bằng chứng QC thủ công cho mobile.
- **Đang xây (ITA-34 xếp hạng):** REQ-F-050 đến REQ-F-052 có pgTAP, e2e và unit trong cây làm việc nhưng chưa commit khi viết; cần kiểm lại sau khi ITA-34 hoàn tất.
- **REQ-F-037 `[PARTIAL]`:** thiếu tác vụ nền dọn ảnh tin nhắn (Q-007).
- **Thiết kế (05-design):** chưa có DSN-S, DSN-A, DSN-T. Khi viết, mỗi DSN phải `Linked REQ` về REQ-F tương ứng. Bảng logic hiện tại nằm ở migration.
- **ID domain:** BF, BR dùng tiền tố domain trong một file; REQ-F, REQ-N, SCR, Q, A dùng số toàn cục. Đã ghi ở `AGENTS.md` mục E.

## 3. Bảng truy vết

Cột BF và BR lấy từ khối REQ-F trong [srs.md](../../04-system/srs.md). Cột SCR lấy từ bảng SCR. Test và task theo domain (mục 4).

| REQ-F     | Domain | Tên                                                | BF                     | BR                                             | SCR            | Hiện trạng |
| --------- | ------ | -------------------------------------------------- | ---------------------- | ---------------------------------------------- | -------------- | ---------- |
| REQ-F-001 | PLT    | Đăng ký tài khoản bằng email                       | BF-PLT-001             | BR-PLT-001, BR-PLT-002                         | SCR-02         | BUILT      |
| REQ-F-002 | PLT    | Đăng nhập, đăng xuất, đặt lại mật khẩu             | BF-PLT-002             | BR-PLT-001, BR-PLT-004                         | SCR-01, SCR-03 | BUILT      |
| REQ-F-003 | PLT    | Chọn ngôn ngữ giao diện                            | BF-PLT-003             | BR-PLT-002                                     | SCR-05         | BUILT      |
| REQ-F-004 | PLT    | Hộp thông báo trong app                            | BF-PLT-004             | BR-PLT-008                                     | SCR-14         | BUILT      |
| REQ-F-005 | PLT    | Báo cáo nội dung và người dùng                     | BF-PLT-005             | BR-PLT-005                                     | SCR-06         | BUILT      |
| REQ-F-006 | PLT    | Chặn người dùng                                    | BF-PLT-006             | BR-PLT-003                                     | SCR-06         | BUILT      |
| REQ-F-007 | PLT    | Kiểm duyệt nội dung và tài khoản                   | BF-PLT-007             | BR-PLT-004, BR-PLT-005                         | SCR-21         | BUILT      |
| REQ-F-008 | PLT    | Lọc từ khóa tự động                                | BF-PLT-008             | BR-PLT-006                                     | SCR-21         | BUILT      |
| REQ-F-009 | PLT    | Xóa tài khoản                                      | BF-PLT-009             | BR-PLT-007                                     | SCR-05         | BUILT      |
| REQ-F-010 | PRO    | Hoàn tất onboarding                                | BF-PRO-001             | BR-PRO-001                                     | SCR-04         | BUILT      |
| REQ-F-011 | PRO    | Quản lý hồ sơ cá nhân                              | BF-PRO-002             | BR-PRO-001, BR-PRO-003                         | SCR-05         | BUILT      |
| REQ-F-012 | PRO    | Quyền riêng tư hồ sơ                               | BF-PRO-003             | BR-PRO-002                                     | SCR-05         | BUILT      |
| REQ-F-013 | PRO    | Theo dõi và bỏ theo dõi                            | BF-PRO-004             | BR-PLT-003                                     | SCR-06         | BUILT      |
| REQ-F-014 | PRO    | Xem hồ sơ người chơi khác                          | BF-PRO-005             | BR-PRO-002                                     | SCR-06         | BUILT      |
| REQ-F-015 | FED    | Đăng bài                                           | BF-FED-001             | BR-FED-001, BR-PLT-006                         | SCR-07         | BUILT      |
| REQ-F-016 | FED    | Xem bảng tin                                       | BF-FED-002             | BR-FED-002, BR-PLT-003, BR-PLT-004, BR-PLT-005 | SCR-07         | BUILT      |
| REQ-F-017 | FED    | Bình luận                                          | BF-FED-003             | BR-FED-001                                     | SCR-07         | BUILT      |
| REQ-F-018 | FED    | Thích và bỏ thích bài                              | BF-FED-004             | BR-FED-003                                     | SCR-07         | BUILT      |
| REQ-F-019 | FED    | Sửa và xóa bài của mình                            | BF-FED-005             | BR-FED-001                                     | SCR-07         | BUILT      |
| REQ-F-020 | PTN    | Thiết lập vị trí nhà, lịch rảnh và khả năng bị tìm | BF-PTN-001, BF-PTN-005 | BR-PTN-001                                     | SCR-05, SCR-08 | BUILT      |
| REQ-F-021 | PTN    | Tìm bạn chơi                                       | BF-PTN-002             | BR-PTN-002, BR-PTN-001, BR-PLT-003             | SCR-08         | BUILT      |
| REQ-F-022 | PTN    | Gửi lời mời chơi                                   | BF-PTN-003             | BR-PTN-003                                     | SCR-08         | BUILT      |
| REQ-F-023 | PTN    | Phản hồi lời mời chơi                              | BF-PTN-004             | BR-PTN-003                                     | SCR-08         | BUILT      |
| REQ-F-024 | CLB    | Tạo CLB                                            | BF-CLB-001             | BR-CLB-001                                     | SCR-09         | BUILT      |
| REQ-F-025 | CLB    | Tham gia và rời CLB                                | BF-CLB-002             | BR-CLB-001, BR-CLB-005                         | SCR-09, SCR-10 | BUILT      |
| REQ-F-026 | CLB    | Quản lý thành viên và vai trò CLB                  | BF-CLB-003             | BR-CLB-001                                     | SCR-10         | BUILT      |
| REQ-F-027 | CLB    | Tạo và quản lý buổi chơi                           | BF-CLB-004             | BR-CLB-002, BR-CLB-004, BR-CLB-005             | SCR-11         | BUILT      |
| REQ-F-028 | CLB    | Tham gia buổi chơi và hàng chờ                     | BF-CLB-005             | BR-CLB-002, BR-CLB-004                         | SCR-11         | BUILT      |
| REQ-F-029 | CLB    | Hiển thị chia chi phí                              | BF-CLB-006             | BR-CLB-003                                     | SCR-11         | BUILT      |
| REQ-F-030 | CLB    | Nhắc lịch buổi chơi                                | BF-CLB-007             | BR-CLB-006                                     | SCR-11         | BUILT      |
| REQ-F-031 | CLB    | Ghi kết quả trận                                   | BF-CLB-008             | BR-CLB-007                                     | SCR-11         | BUILT      |
| REQ-F-032 | CLB    | Xác nhận hoặc phản đối kết quả                     | BF-CLB-009             | BR-CLB-008                                     | SCR-11         | BUILT      |
| REQ-F-033 | CHT    | Nhắn tin 1-1                                       | BF-CHT-001             | BR-CHT-001, BR-PLT-003, BR-PLT-004             | SCR-12, SCR-13 | BUILT      |
| REQ-F-034 | CHT    | Trạng thái đọc và số chưa đọc                      | BF-CHT-002             | BR-CHT-001                                     | SCR-12, SCR-13 | BUILT      |
| REQ-F-035 | CHT    | Gửi tin khi mất mạng                               | BF-CHT-003             | BR-CHT-001                                     | SCR-13         | BUILT      |
| REQ-F-036 | CHT    | Chặn và báo cáo từ hội thoại                       | BF-CHT-004             | BR-PLT-003, BR-PLT-005                         | SCR-13         | BUILT      |
| REQ-F-037 | CHT    | Lưu trữ và xóa tin cũ                              | BF-CHT-005             | BR-CHT-002                                     | SCR-13         | PARTIAL    |
| REQ-F-038 | CRT    | Duyệt sân trên bản đồ và danh sách                 | BF-CRT-001             | BR-CRT-003                                     | SCR-15         | BUILT      |
| REQ-F-039 | CRT    | Xem chi tiết sân và liên hệ                        | BF-CRT-002             | BR-CRT-003                                     | SCR-16         | BUILT      |
| REQ-F-040 | CRT    | Đánh giá sân                                       | BF-CRT-003             | BR-CRT-001, BR-PLT-005                         | SCR-16         | BUILT      |
| REQ-F-041 | CRT    | Đề xuất sân mới                                    | BF-CRT-004             | BR-CRT-002                                     | SCR-17, SCR-23 | BUILT      |
| REQ-F-042 | CRT    | Quản trị dữ liệu sân                               | BF-CRT-005             | BR-CRT-002                                     | SCR-22, SCR-23 | BUILT      |
| REQ-F-043 | TRN    | Tạo và quản lý giải đấu                            | BF-TRN-001             | BR-TRN-001                                     | SCR-18         | BUILT      |
| REQ-F-044 | TRN    | Đăng ký giải                                       | BF-TRN-002             | BR-TRN-001                                     | SCR-19         | BUILT      |
| REQ-F-045 | TRN    | Duyệt đăng ký                                      | BF-TRN-003             | BR-TRN-001                                     | SCR-19         | BUILT      |
| REQ-F-046 | TRN    | Sinh bảng đấu và bắt đầu giải                      | BF-TRN-004             | BR-TRN-002, BR-TRN-001                         | SCR-19         | BUILT      |
| REQ-F-047 | TRN    | Nhập điểm trận giải                                | BF-TRN-005             | BR-TRN-003, BR-CLB-007                         | SCR-19         | BUILT      |
| REQ-F-048 | TRN    | Giải quyết tranh chấp điểm                         | BF-TRN-006             | BR-TRN-003                                     | SCR-19         | BUILT      |
| REQ-F-049 | TRN    | Hiển thị kết quả và nhà vô địch                    | BF-TRN-007             | BR-TRN-002                                     | SCR-18, SCR-19 | BUILT      |
| REQ-F-050 | TRN    | Tính rating Glicko-2                               | BF-TRN-008             | BR-TRN-004, BR-CLB-008                         | SCR-20         | BUILT      |
| REQ-F-051 | TRN    | Xem bảng xếp hạng                                  | BF-TRN-009             | BR-TRN-005, BR-PLT-003                         | SCR-20         | BUILT      |
| REQ-F-052 | TRN    | Hiển thị rating trên hồ sơ                         | BF-TRN-010             | BR-TRN-005                                     | SCR-06         | BUILT      |
| REQ-F-053 | BKG    | Xem lịch trống và giá của sân                      | BF-BKG-001             | BR-BKG-001                                     | SCR-24         | PLANNED    |
| REQ-F-054 | BKG    | Đặt sân                                            | BF-BKG-002             | BR-BKG-001, BR-BKG-002                         | SCR-24         | PLANNED    |
| REQ-F-055 | BKG    | Hủy đặt sân                                        | BF-BKG-003             | BR-BKG-002                                     | SCR-25         | PLANNED    |
| REQ-F-056 | BKG    | Chủ sân quản lý lịch và giá                        | BF-BKG-004             | BR-BKG-001                                     | SCR-27         | PLANNED    |
| REQ-F-057 | BKG    | Trả tại sân hoặc chuyển khoản VietQR               | BF-BKG-005             | BR-BKG-003                                     | SCR-24         | PLANNED    |
| REQ-F-058 | BKG    | Thanh toán online (mock)                           | BF-BKG-006             | BR-BKG-003                                     | SCR-26         | PLANNED    |
| REQ-F-059 | BKG    | Hoàn tiền khi hủy (mock)                           | BF-BKG-007             | BR-BKG-003                                     | SCR-26         | PLANNED    |
| REQ-F-060 | BKG    | Đối soát thanh toán                                | BF-BKG-008             | BR-BKG-003                                     | SCR-27         | PLANNED    |

## 4. Test và task theo domain

Đường dẫn: pgTAP ở `supabase/tests/`, e2e ở `apps/web/e2e/`, unit ở `packages/core/src/`.

| Domain | Test                                                                                                                                                                                          | Task (commit `ITA-n`)                                             |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| PLT    | pgTAP `safety.test.sql`, `profiles.test.sql`, `seed_accounts.test.sql`; e2e `auth.e2e.ts`; unit `auth.test.ts`, `safety.test.ts`, `content-filter.test.ts`, `route-decision.test.ts`          | ITA-8, ITA-11, ITA-30, ITA-41 đến ITA-47, ITA-59                  |
| PRO    | pgTAP `player_profile.test.sql`; e2e `profile.e2e.ts`; unit `player-profile.test.ts`                                                                                                          | ITA-23                                                            |
| FED    | pgTAP `feed.test.sql`; e2e `feed.e2e.ts`; unit `feed.test.ts`, `content-filter.test.ts`; script `test-concurrent-likes.mjs`                                                                   | ITA-24                                                            |
| PTN    | pgTAP `partners.test.sql`; unit `partners.test.ts`; script `bench-partners.mjs`                                                                                                               | ITA-26, ITA-52                                                    |
| CLB    | pgTAP `clubs_sessions.test.sql`; e2e `clubs-sessions.e2e.ts`; unit `clubs.test.ts`                                                                                                            | ITA-27, ITA-53                                                    |
| CHT    | pgTAP `chat.test.sql`; e2e `realtime-inbox.e2e.ts`; unit `chat.test.ts`, `realtime.test.ts`                                                                                                   | ITA-28, ITA-42, ITA-43                                            |
| CRT    | pgTAP `courts.test.sql`, `court_reviews.test.sql`; e2e `courts.e2e.ts`, `court-discovery.e2e.ts`; unit `courts.test.ts`, `court-discovery.test.ts`                                            | ITA-25, ITA-29                                                    |
| TRN    | pgTAP `tournaments.test.sql`, `ratings.test.sql`; e2e `tournaments.e2e.ts`, `rankings.e2e.ts`; unit `tournament-bracket.test.ts`, `tournaments.test.ts`, `glicko2.test.ts`, `ratings.test.ts` | ITA-33, ITA-34 (xếp hạng; file chưa commit khi viết tài liệu này) |
| BKG    | chưa có                                                                                                                                                                                       | chưa có task R3 (CTO tạo sau R2)                                  |

## 5. REQ-N và cách kiểm chứng

| REQ-N                    | Cách kiểm chứng hiện có                                                                                             |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| REQ-N-001                | `EXPLAIN ANALYZE` trên 1.002 bài seed (docs/feed.md)                                                                |
| REQ-N-002                | `pnpm db:bench:partners`                                                                                            |
| REQ-N-003                | e2e `realtime-inbox.e2e.ts`, `safety.integration.test.ts` (cần `SUPABASE_INTEGRATION=1`), đo web-web của QC         |
| REQ-N-004                | pgTAP toàn bộ `supabase/tests/`                                                                                     |
| REQ-N-006                | cấu hình `supabase/config.jsonc`, e2e `auth.e2e.ts`                                                                 |
| REQ-N-007                | pgTAP `partners.test.sql`, `player_profile.test.sql`                                                                |
| REQ-N-008                | unit test khóa i18n (`pnpm test`)                                                                                   |
| REQ-N-010, 011, 014      | `pnpm verify`, `pnpm verify:db`, README Quickstart (QC transcript)                                                  |
| REQ-N-005, 009, 012, 015 | chưa đo được ở phase local (xem Q-011, Q-015, A-013; Ban đã chấp nhận, ngưỡng `[TBD]` đến khi có hạ tầng công khai) |
| REQ-N-013                | pgTAP `clubs_sessions.test.sql`, `scripts/test-concurrent-likes.mjs`                                                |

## Lịch sử

- 2026-11-28: tạo file (ITA-65).
