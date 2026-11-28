---
type: repo-pointer
title: "Con trỏ nguồn thô của bộ requirement Badminton Social Network"
status: reviewed
updated: 2026-11-28
sources: []
---

# Repo pointer: nguồn của bộ requirement

Dự án không có khách hàng ngoài; "khách" là Ban (owner). Các nguồn dưới đây là gốc của mọi `sources:` trong `docs/req/`. Thứ tự là thứ tự ưu tiên khi hai nguồn mâu thuẫn.

| Mã nguồn | Nguồn                                     | Vị trí                                                                                                                  | Ghi chú                                                                      |
| -------- | ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| S1       | Strategy bản 2, đã Ban duyệt có điều kiện | Paperclip ITA-2, document `strategy` rev 2                                                                              | Phạm vi 8 nhóm tính năng, 3 đợt phát hành, KPI, rủi ro, việc cần bắt đầu sớm |
| S2       | Kế hoạch kỹ thuật của CTO                 | Paperclip ITA-5, document `r1-tech-plan` rev 3                                                                          | Definition of done của phase local, kiến trúc, danh sách task R1/R2/R3       |
| S3       | Hiện trạng đã xây                         | repo `badminton-social` tại commit `2c149ac` (code, `supabase/migrations/*`, `supabase/tests/*`, `apps/web/e2e/*`)      | Nguồn sự thật về hành vi đã có                                               |
| S4       | Tài liệu kỹ thuật theo tính năng          | `README.md`, `docs/feed.md`, `docs/chat.md`, `docs/court-map.md`, `docs/safety.md`, `docs/tournaments.md`, `docs/ci.md` | Quy tắc và ngưỡng đã hiện thực                                               |
| S5       | Báo cáo QC R1                             | `docs/qa/r1-e2e-report.md` (verdict FAIL tại `f7d4db9`, các lỗi D1 đến D11 đã được sửa ở các commit ITA-41 đến ITA-59)  | Khoảng cách, tính chất parity web/mobile (O1)                                |
| S6       | Log quyết định của Ban                    | `/Users/ominext/Documents/AI_Repo/IT_Apartment/board-decisions.md`                                                      | Lựa chọn và các hạng mục hoãn của Ban                                        |

Cách trích dẫn: `S1#§3` là mục 3 của strategy; `S4:feed.md` là file `docs/feed.md`; `S3:migrations/20261128001000_clubs_sessions.sql` là một file cụ thể.

## Lịch sử

- 2026-11-28: tạo file (ITA-65).
