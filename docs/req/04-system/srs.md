---
type: srs
title: "Tài liệu yêu cầu hệ thống (SRS): Badminton Social Network"
status: draft
updated: 2026-11-29
sources:
  [
    ../03-business/brd.md,
    ../03-business/functions.md,
    ../03-business/business-rules.md,
    ../00-request/repo-pointer.md#S2,
    ../00-request/repo-pointer.md#S3,
    ../00-request/repo-pointer.md#S4,
  ]
---

# SRS: Yêu cầu hệ thống

> Chủ ngữ là hệ thống. Mỗi `REQ-F` neo về `BF` và `BR` ở tầng nghiệp vụ. Nhãn hiện trạng: `[BUILT]` đã có trong repo, `[PARTIAL]` có một phần, `[PLANNED]` chưa xây (R3). Ưu tiên: bắt buộc, nên có, có thể.

## 1. Tổng quan

- **Phạm vi hệ thống:** web (Next.js) và mobile (Expo) trên Supabase local, phục vụ 8 nhóm tính năng và nền tảng đi kèm. Chi tiết nghiệp vụ ở [brd.md](../03-business/brd.md).
- **Ngoài phạm vi:** theo [brd.md §3](../03-business/brd.md): chat nhóm, video, push, OAuth, OTP, thanh toán thật, deploy công khai, store.
- **Bối cảnh nghiệp vụ:** xem BRD, không lặp lại.

```mermaid
flowchart LR
    SH1([SH-01 Người chơi]) --> SYS
    SH2([SH-02 Chủ CLB]) --> SYS
    SH3([SH-03 Người tổ chức giải]) --> SYS
    SH4([SH-04 Chủ sân]) -.R3.-> SYS
    SH5([SH-05 Kiểm duyệt viên]) --> SYS
    SYS[Badminton Social Network: web + mobile + Supabase local]
    OSM[(OpenStreetMap tiles)] -->|IF-01| SYS
    SYS -->|IF-02| MAIL[(Mailpit local)]
    SYS <-->|IF-03 mock| PAY[(PaymentProvider mock)]
    SYS -->|IF-04| EXT[(Điện thoại, Zalo)]
```

**Domain.** Cây domain canonical ở [functions.md](../03-business/functions.md): PLT, PRO, FED, PTN, CLB, CHT, CRT, TRN, BKG.

## 2. Yêu cầu chức năng (REQ-F)

> Tiêu chí nghiệm thu viết dạng hệ thống phản ứng thế nào kèm ngưỡng, kiểm được đúng sai.

### REQ-F-001 · Nền tảng · Đăng ký tài khoản bằng email · bắt buộc · `[BUILT]`

- **Yêu cầu:** Hệ thống phải cho phép người dùng đăng ký bằng email và mật khẩu, và yêu cầu xác nhận email trước khi dùng.
- **Nguồn:** `functions.md#BF-PLT-001`; quy tắc: `business-rules.md#BR-PLT-001`, `business-rules.md#BR-PLT-002`
- **Tiêu chí nghiệm thu:**
  - Mật khẩu dưới 8 ký tự bị từ chối kèm thông báo đã dịch.
  - Sau khi đăng ký, hệ thống hiển thị màn hình "kiểm tra email"; đăng ký bằng email đã có hiển thị cùng màn hình.
  - Email xác nhận có trong hộp thư local (Mailpit) và liên kết đưa người dùng vào onboarding.
  - Mỗi lần đăng ký tạo đúng một hồ sơ, `locale` lấy theo lựa chọn, mặc định `vi`.
- **Ưu tiên:** bắt buộc
- **Ghi chú:** Mobile dùng cầu nối `/auth/mobile` do mail không chứa được liên kết `exp://`.

### REQ-F-002 · Nền tảng · Đăng nhập, đăng xuất, đặt lại mật khẩu · bắt buộc · `[BUILT]`

- **Yêu cầu:** Hệ thống phải cho phép đăng nhập, đăng xuất, đặt lại mật khẩu qua email; chặn người chưa đăng nhập khỏi các màn hình ngoài danh sách công khai.
- **Nguồn:** `functions.md#BF-PLT-002`; quy tắc: `business-rules.md#BR-PLT-001`, `business-rules.md#BR-PLT-004`
- **Tiêu chí nghiệm thu:**
  - Truy cập một route bảo vệ khi chưa đăng nhập chuyển tới `/sign-in?next=<route>` và quay lại route sau khi đăng nhập (chỉ đường dẫn cùng origin).
  - Sai mật khẩu hiển thị lỗi bằng ngôn ngữ đang chọn (vi hoặc en).
  - Form đặt lại mật khẩu không tiết lộ email có tồn tại hay không.
  - Tài khoản bị cấm không đăng nhập được và phiên hiện tại bị đưa về `/sign-in`.
  - Tài khoản seed (mật khẩu `Password123!`) đăng nhập được.
- **Ưu tiên:** bắt buộc
- **Ghi chú:** Chặn đăng nhập sau cấm: S5 flow 8e.

### REQ-F-003 · Nền tảng · Chọn ngôn ngữ giao diện · bắt buộc · `[BUILT]`

- **Yêu cầu:** Hệ thống phải hiển thị toàn bộ giao diện bằng tiếng Việt hoặc tiếng Anh theo lựa chọn của người dùng và nhớ lựa chọn đó.
- **Nguồn:** `functions.md#BF-PLT-003`; quy tắc: `business-rules.md#BR-PLT-002`
- **Tiêu chí nghiệm thu:**
  - Mọi chuỗi giao diện có cả hai bản `vi` và `en`; thiếu hoặc thừa khóa làm bài kiểm tra tự động thất bại.
  - Số tiền hiển thị `150.000 ₫` ở `vi` và `₫150,000` ở `en`; ngày giờ theo múi giờ Asia/Ho_Chi_Minh.
  - Người đã đăng nhập: ngôn ngữ lưu vào hồ sơ và được áp dụng lại khi đăng nhập ở thiết bị khác.
- **Ưu tiên:** bắt buộc
- **Ghi chú:** Mobile: nút đổi ngôn ngữ trong Expo Go từng lỗi (D6), đã sửa ở ITA-46; chưa xác nhận lại trên thiết bị.

### REQ-F-004 · Nền tảng · Hộp thông báo trong app · bắt buộc · `[BUILT]`

- **Yêu cầu:** Hệ thống phải tạo và hiển thị thông báo trong app (lời mời, nhắc lịch, bình luận, lượt thích, tin nhắn, sự kiện giải đấu), có số chưa đọc, đánh dấu đã đọc, và tôn trọng tùy chọn loại thông báo.
- **Nguồn:** `functions.md#BF-PLT-004`; quy tắc: `business-rules.md#BR-PLT-008`
- **Tiêu chí nghiệm thu:**
  - Thông báo mới xuất hiện ở huy hiệu không cần tải lại trang (đo trên web).
  - Không tạo thông báo cho hành động của chính mình, giữa hai người đã chặn nhau, hoặc loại đã tắt.
  - "Đánh dấu tất cả đã đọc" đưa số chưa đọc về 0 trên web và mobile.
  - Mở hội thoại xóa thông báo tin nhắn của hội thoại đó (một thông báo chưa đọc cho mỗi hội thoại).
- **Ưu tiên:** bắt buộc
- **Ghi chú:** Không có thông báo đẩy (ngoài phạm vi, Q-009).

### REQ-F-005 · Nền tảng · Báo cáo nội dung và người dùng · bắt buộc · `[BUILT]`

- **Yêu cầu:** Hệ thống phải cho phép người dùng báo cáo bài viết, bình luận, đánh giá sân, người dùng và hội thoại với lý do (spam, quấy rối, không phù hợp, khác).
- **Nguồn:** `functions.md#BF-PLT-005`; quy tắc: `business-rules.md#BR-PLT-005`
- **Tiêu chí nghiệm thu:**
  - Báo cáo được tạo và người báo cáo chỉ đọc được báo cáo của mình; kiểm duyệt viên đọc tất cả; người khác không đọc được.
  - Báo cáo xuất hiện trong hàng đợi của kiểm duyệt viên.
- **Ưu tiên:** bắt buộc

### REQ-F-006 · Nền tảng · Chặn người dùng · bắt buộc · `[BUILT]`

- **Yêu cầu:** Hệ thống phải cho phép người dùng chặn và bỏ chặn người khác.
- **Nguồn:** `functions.md#BF-PLT-006`; quy tắc: `business-rules.md#BR-PLT-003`
- **Tiêu chí nghiệm thu:**
  - Sau khi A chặn B, hai bên không gửi được tin nhắn; thông báo lỗi `chat:error.blocked` hiện ở cả hai phía.
  - Quan hệ theo dõi giữa A và B bị xóa cả hai chiều.
  - B không còn thấy bài của A trong bảng tin và A không xuất hiện trong kết quả tìm bạn của B.
- **Ưu tiên:** bắt buộc
- **Ghi chú:** Danh sách người đã chặn không có màn hình riêng; trạng thái chặn xem được ở nút chặn trong chat (D11).

### REQ-F-007 · Nền tảng · Kiểm duyệt nội dung và tài khoản · bắt buộc · `[BUILT]`

- **Yêu cầu:** Hệ thống phải cung cấp hàng đợi báo cáo cho kiểm duyệt viên với hành động bỏ qua, ẩn, gỡ, cảnh cáo, cấm, và ghi nhật ký mọi hành động.
- **Nguồn:** `functions.md#BF-PLT-007`; quy tắc: `business-rules.md#BR-PLT-004`, `business-rules.md#BR-PLT-005`
- **Tiêu chí nghiệm thu:**
  - Chỉ vai trò `moderator` và `admin` truy cập được `/admin/reports` và thực hiện hành động.
  - Nội dung bị ẩn biến mất với người khác và vẫn hiện với tác giả.
  - Mỗi hành động tạo một dòng `admin_actions`.
  - Cấm tài khoản đặt `banned_at` và chặn đăng nhập.
- **Ưu tiên:** bắt buộc
- **Ghi chú:** Chỉ có trên web ở phase 1 (A-002 đã chốt, Q-003).

### REQ-F-008 · Nền tảng · Lọc từ khóa tự động · nên có · `[BUILT]`

- **Yêu cầu:** Hệ thống phải gắn cờ nội dung có từ khóa nhạy cảm vào hàng đợi mà không chặn đăng.
- **Nguồn:** `functions.md#BF-PLT-008`; quy tắc: `business-rules.md#BR-PLT-006`
- **Tiêu chí nghiệm thu:**
  - Nội dung chứa từ trong danh sách tạo một báo cáo mở không có người báo cáo, lý do `spam` hoặc `inappropriate`.
  - Nội dung vẫn được đăng.
  - Danh sách từ ở client và ở cơ sở dữ liệu giống nhau; bài kiểm tra tự động thất bại khi lệch.
- **Ưu tiên:** nên có

### REQ-F-009 · Nền tảng · Xóa tài khoản · bắt buộc · `[BUILT]`

- **Yêu cầu:** Hệ thống phải cho phép người dùng tự xóa tài khoản sau khi xác nhận bằng chuỗi `DELETE`.
- **Nguồn:** `functions.md#BF-PLT-009`; quy tắc: `business-rules.md#BR-PLT-007`
- **Tiêu chí nghiệm thu:**
  - Không gửi `{"confirm":"DELETE"}` thì yêu cầu bị từ chối.
  - Sau khi xóa, hồ sơ, thông báo, chặn, tùy chọn và tệp lưu trữ của người dùng không còn.
  - Báo cáo và nhật ký kiểm duyệt còn nguyên, không liên kết tới người dùng.
  - Người dùng không đăng nhập lại được bằng tài khoản đã xóa.
- **Ưu tiên:** bắt buộc

### REQ-F-010 · Hồ sơ · Hoàn tất onboarding · bắt buộc · `[BUILT]`

- **Yêu cầu:** Hệ thống phải yêu cầu người dùng mới nhập trình độ và khu vực trước khi vào phần còn lại của app.
- **Nguồn:** `functions.md#BF-PRO-001`; quy tắc: `business-rules.md#BR-PRO-001`
- **Tiêu chí nghiệm thu:**
  - Người dùng đã đăng nhập nhưng chưa nhập trình độ và quận luôn được chuyển tới `/onboarding` (web) hoặc màn hình onboarding (mobile).
  - Sau khi hoàn tất, người dùng vào bảng tin.
  - Màn hình không bị vòng lặp chuyển hướng trên mobile.
- **Ưu tiên:** bắt buộc
- **Ghi chú:** Lỗi D1 ở mobile đã sửa ở ITA-41.

### REQ-F-011 · Hồ sơ · Quản lý hồ sơ cá nhân · bắt buộc · `[BUILT]`

- **Yêu cầu:** Hệ thống phải cho phép người chơi sửa trình độ (1 đến 7), phong cách chơi, tay thuận, giới thiệu (tối đa 280 ký tự), khu vực và ảnh đại diện.
- **Nguồn:** `functions.md#BF-PRO-002`; quy tắc: `business-rules.md#BR-PRO-001`, `business-rules.md#BR-PRO-003`
- **Tiêu chí nghiệm thu:**
  - Giá trị trình độ ngoài 1 đến 7 bị từ chối.
  - Giới thiệu dài hơn 280 ký tự bị từ chối.
  - Ảnh JPEG, PNG, WebP đến 5 MB tải lên được; tệp khác bị từ chối kèm thông báo; ảnh HEIC được chuyển thành JPEG.
  - Thay đổi lưu và hiển thị lại đúng ở lần mở sau.
- **Ưu tiên:** bắt buộc
- **Ghi chú:** Tải ảnh đại diện trên mobile chưa được QC chạy xong (S5 mục 6).

### REQ-F-012 · Hồ sơ · Quyền riêng tư hồ sơ · bắt buộc · `[BUILT]`

- **Yêu cầu:** Hệ thống phải cho người dùng chọn hồ sơ công khai hoặc chỉ thành viên, và ẩn hoặc hiện quận.
- **Nguồn:** `functions.md#BF-PRO-003`; quy tắc: `business-rules.md#BR-PRO-002`
- **Tiêu chí nghiệm thu:**
  - Người chưa đăng nhập không xem được hồ sơ chế độ `members`.
  - Với `show_district` tắt, người khác không thấy quận.
  - Người bị chặn hoặc bị cấm không xem được hồ sơ.
  - Cột riêng tư không đọc trực tiếp từ bảng hồ sơ; chỉ qua view đọc có kiểm soát.
- **Ưu tiên:** bắt buộc

### REQ-F-013 · Hồ sơ · Theo dõi và bỏ theo dõi · nên có · `[BUILT]`

- **Yêu cầu:** Hệ thống phải cho phép người chơi theo dõi và bỏ theo dõi người khác.
- **Nguồn:** `functions.md#BF-PRO-004`; quy tắc: `business-rules.md#BR-PLT-003`
- **Tiêu chí nghiệm thu:**
  - Theo dõi tạo đúng một quan hệ; không tự theo dõi chính mình.
  - Bài của người được theo dõi xuất hiện ở tab bảng tin `following`.
  - Chặn một người xóa quan hệ theo dõi cả hai chiều.
- **Ưu tiên:** nên có

### REQ-F-014 · Hồ sơ · Xem hồ sơ người chơi khác · bắt buộc · `[BUILT]`

- **Yêu cầu:** Hệ thống phải hiển thị hồ sơ của người chơi khác theo quyền riêng tư, kèm rating và trận gần đây khi có.
- **Nguồn:** `functions.md#BF-PRO-005`; quy tắc: `business-rules.md#BR-PRO-002`
- **Tiêu chí nghiệm thu:**
  - Hồ sơ hiển thị đúng theo quy tắc quyền riêng tư của REQ-F-012.
  - Từ hồ sơ có thể theo dõi, nhắn tin, mời chơi và báo cáo.
- **Ưu tiên:** bắt buộc
- **Ghi chú:** Rating ở hồ sơ: REQ-F-052.

### REQ-F-015 · Bảng tin · Đăng bài · bắt buộc · `[BUILT]`

- **Yêu cầu:** Hệ thống phải cho phép đăng bài gồm chữ tối đa 2.000 ký tự và tối đa 4 ảnh.
- **Nguồn:** `functions.md#BF-FED-001`; quy tắc: `business-rules.md#BR-FED-001`, `business-rules.md#BR-PLT-006`
- **Tiêu chí nghiệm thu:**
  - Bài không có chữ và không có ảnh bị từ chối.
  - Chữ dài hơn 2.000 ký tự hoặc hơn 4 ảnh bị từ chối.
  - Ảnh được thu nhỏ còn tối đa 1.600 px (JPEG) trước khi tải lên và tệp lớn hơn 5 MB bị từ chối.
  - Bài lưu tỉnh của tác giả; client không đặt được tỉnh.
- **Ưu tiên:** bắt buộc
- **Ghi chú:** Đăng ảnh trên mobile từng lỗi (D4, D5), đã sửa ở ITA-43, ITA-45.

### REQ-F-016 · Bảng tin · Xem bảng tin · bắt buộc · `[BUILT]`

- **Yêu cầu:** Hệ thống phải hiển thị bảng tin theo hai tab: `following` và `near`, phân trang theo con trỏ.
- **Nguồn:** `functions.md#BF-FED-002`; quy tắc: `business-rules.md#BR-FED-002`, `business-rules.md#BR-PLT-003`, `business-rules.md#BR-PLT-004`, `business-rules.md#BR-PLT-005`
- **Tiêu chí nghiệm thu:**
  - Mỗi trang 20 bài, tối đa 50; chuyển trang không trùng hay sót bài khi có bài mới hoặc bài bị xóa.
  - Bài bị ẩn, gỡ, của tài khoản bị cấm hoặc của người có quan hệ chặn không hiện với người xem.
  - Trang đầu với 1.000 bài seed tải trong dưới 1 giây (xem REQ-N-001).
- **Ưu tiên:** bắt buộc
- **Ghi chú:** Sắp xếp theo độ liên quan chưa có (Q-016).

### REQ-F-017 · Bảng tin · Bình luận · bắt buộc · `[BUILT]`

- **Yêu cầu:** Hệ thống phải cho phép bình luận một cấp dưới bài viết.
- **Nguồn:** `functions.md#BF-FED-003`; quy tắc: `business-rules.md#BR-FED-001`
- **Tiêu chí nghiệm thu:**
  - Bình luận tối đa 1.000 ký tự.
  - Trả lời một bình luận, hoặc bình luận của bài khác, bị từ chối.
  - Tác giả bài xóa được mọi bình luận dưới bài của mình.
  - Số bình luận của bài luôn khớp số bình luận hiển thị.
- **Ưu tiên:** bắt buộc

### REQ-F-018 · Bảng tin · Thích và bỏ thích bài · bắt buộc · `[BUILT]`

- **Yêu cầu:** Hệ thống phải cho phép thích và bỏ thích bài, idempotent.
- **Nguồn:** `functions.md#BF-FED-004`; quy tắc: `business-rules.md#BR-FED-003`
- **Tiêu chí nghiệm thu:**
  - Thích hai lần không tăng số đếm lên hai.
  - Chạy đồng thời nhiều thao tác thích đều được cộng đúng vào số đếm.
- **Ưu tiên:** bắt buộc

### REQ-F-019 · Bảng tin · Sửa và xóa bài của mình · nên có · `[BUILT]`

- **Yêu cầu:** Hệ thống phải cho tác giả sửa chữ và ảnh, hoặc xóa hẳn bài của mình.
- **Nguồn:** `functions.md#BF-FED-005`; quy tắc: `business-rules.md#BR-FED-001`
- **Tiêu chí nghiệm thu:**
  - Chỉ tác giả sửa hoặc xóa được.
  - Xóa bài loại nó khỏi mọi bảng tin; bình luận và lượt thích xóa theo; tệp ảnh được xóa khỏi kho lưu trữ (làm hết sức).
- **Ưu tiên:** nên có

### REQ-F-020 · Tìm bạn chơi · Thiết lập vị trí nhà, lịch rảnh và khả năng bị tìm · bắt buộc · `[BUILT]`

- **Yêu cầu:** Hệ thống phải cho người chơi đặt điểm nhà (bằng GPS hoặc quận), khai lịch rảnh theo thứ và giờ, và bật hoặc tắt việc xuất hiện trong tìm bạn.
- **Nguồn:** `functions.md#BF-PTN-001`, `functions.md#BF-PTN-005`; quy tắc: `business-rules.md#BR-PTN-001`
- **Tiêu chí nghiệm thu:**
  - Điểm nhà được làm tròn lưới 0,01 độ trước khi lưu và client không đọc được cột này.
  - Điểm ngoài giới hạn lãnh thổ Việt Nam bị từ chối.
  - Khung rảnh có giờ kết thúc sau giờ bắt đầu; thứ từ 1 đến 7.
  - Người tắt khả năng bị tìm không xuất hiện trong bất kỳ kết quả nào.
- **Ưu tiên:** bắt buộc

### REQ-F-021 · Tìm bạn chơi · Tìm bạn chơi · bắt buộc · `[BUILT]`

- **Yêu cầu:** Hệ thống phải cho phép tìm người chơi theo khoảng cách, trình độ, phong cách và lịch rảnh.
- **Nguồn:** `functions.md#BF-PTN-002`; quy tắc: `business-rules.md#BR-PTN-002`, `business-rules.md#BR-PTN-001`, `business-rules.md#BR-PLT-003`
- **Tiêu chí nghiệm thu:**
  - Kết quả chỉ gồm người đáp ứng điều kiện BR-PTN-002, gần nhất trước.
  - Kết quả không chứa tọa độ; khoảng cách là số km nguyên từ 1 trở lên.
  - Truy vấn p95 dưới 300 ms với 10.000 hồ sơ (REQ-N-002).
  - Bộ lọc 20 km, trình độ từ 5, đôi thu hẹp danh sách (flow 4a của QC: 17 xuống 4).
- **Ưu tiên:** bắt buộc

### REQ-F-022 · Tìm bạn chơi · Gửi lời mời chơi · bắt buộc · `[BUILT]`

- **Yêu cầu:** Hệ thống phải cho phép gửi lời mời chơi kèm ghi chú tối đa 280 ký tự.
- **Nguồn:** `functions.md#BF-PTN-003`; quy tắc: `business-rules.md#BR-PTN-003`
- **Tiêu chí nghiệm thu:**
  - Không mời được chính mình.
  - Một cặp theo mỗi chiều chỉ có một lời mời đang mở.
  - Người nhận nhận được thông báo.
- **Ưu tiên:** bắt buộc
- **Ghi chú:** Lời mời trên mobile chỉ một chạm, không có sân, giờ hay ghi chú (S5#O1).

### REQ-F-023 · Tìm bạn chơi · Phản hồi lời mời chơi · bắt buộc · `[BUILT]`

- **Yêu cầu:** Hệ thống phải cho người nhận chấp nhận hoặc từ chối, người gửi hủy lời mời.
- **Nguồn:** `functions.md#BF-PTN-004`; quy tắc: `business-rules.md#BR-PTN-003`
- **Tiêu chí nghiệm thu:**
  - Trạng thái chuyển đúng theo vai: người nhận chấp nhận hoặc từ chối, người gửi hủy; bên khác bị từ chối.
  - Người gửi nhận thông báo khi lời mời được chấp nhận hoặc từ chối.
- **Ưu tiên:** bắt buộc

### REQ-F-024 · CLB và buổi chơi · Tạo CLB · bắt buộc · `[BUILT]`

- **Yêu cầu:** Hệ thống phải cho người dùng lập CLB với tên, mô tả và chính sách vào công khai hoặc cần duyệt; người lập là chủ CLB.
- **Nguồn:** `functions.md#BF-CLB-001`; quy tắc: `business-rules.md#BR-CLB-001`
- **Tiêu chí nghiệm thu:**
  - Tên 2 đến 80 ký tự, mô tả tối đa 1.000 ký tự.
  - CLB có đúng một chủ.
  - Tạo được trên web; trên mobile chưa có, web-only ở phase 1 (A-002 đã chốt, Q-003).
- **Ưu tiên:** bắt buộc

### REQ-F-025 · CLB và buổi chơi · Tham gia và rời CLB · bắt buộc · `[BUILT]`

- **Yêu cầu:** Hệ thống phải cho người dùng vào CLB công khai ngay, gửi yêu cầu chờ duyệt vào CLB cần duyệt, và rời hoặc rút yêu cầu.
- **Nguồn:** `functions.md#BF-CLB-002`; quy tắc: `business-rules.md#BR-CLB-001`, `business-rules.md#BR-CLB-005`
- **Tiêu chí nghiệm thu:**
  - Vào CLB `public` cho trạng thái `active`; CLB `approval` cho `pending`.
  - Tham gia hai lần không tạo bản ghi trùng.
  - Chủ CLB không rời được trước khi chuyển quyền.
  - Rời CLB đưa người dùng ra khỏi các buổi chơi `club` sắp diễn ra.
- **Ưu tiên:** bắt buộc

### REQ-F-026 · CLB và buổi chơi · Quản lý thành viên và vai trò CLB · bắt buộc · `[BUILT]`

- **Yêu cầu:** Hệ thống phải cho quản trị CLB duyệt hoặc từ chối yêu cầu, chủ CLB đổi vai trò và chuyển quyền, quản trị xóa thành viên.
- **Nguồn:** `functions.md#BF-CLB-003`; quy tắc: `business-rules.md#BR-CLB-001`
- **Tiêu chí nghiệm thu:**
  - Quản trị viên không xóa được chủ hoặc quản trị viên khác; chủ làm được.
  - Chuyển quyền chủ biến chủ cũ thành quản trị viên.
  - Thành viên thấy danh sách thành viên đang hoạt động; chỉ quản trị thấy yêu cầu chờ duyệt.
- **Ưu tiên:** bắt buộc

### REQ-F-027 · CLB và buổi chơi · Tạo và quản lý buổi chơi · bắt buộc · `[BUILT]`

- **Yêu cầu:** Hệ thống phải cho người dùng (chủ buổi hoặc quản trị CLB) tạo buổi chơi với sân, giờ, số chỗ, khoảng trình độ, chi phí, chế độ hiển thị và giờ chốt hủy; sửa và hủy buổi.
- **Nguồn:** `functions.md#BF-CLB-004`; quy tắc: `business-rules.md#BR-CLB-002`, `business-rules.md#BR-CLB-004`, `business-rules.md#BR-CLB-005`
- **Tiêu chí nghiệm thu:**
  - Số chỗ từ 2 đến 40; giờ kết thúc sau giờ bắt đầu; trình độ nhỏ nhất không lớn hơn lớn nhất.
  - Buổi `club` bắt buộc có CLB.
  - Không giảm số chỗ xuống dưới số người đã vào.
  - Hủy buổi gửi thông báo tới mọi người tham gia.
- **Ưu tiên:** bắt buộc
- **Ghi chú:** Tạo buổi chơi chỉ có trên web (Q-003).

### REQ-F-028 · CLB và buổi chơi · Tham gia buổi chơi và hàng chờ · bắt buộc · `[BUILT]`

- **Yêu cầu:** Hệ thống phải cho người dùng tham gia, vào hàng chờ khi đầy, rời, và tự thăng hàng chờ khi có chỗ.
- **Nguồn:** `functions.md#BF-CLB-005`; quy tắc: `business-rules.md#BR-CLB-002`, `business-rules.md#BR-CLB-004`
- **Tiêu chí nghiệm thu:**
  - Số người `joined` không bao giờ vượt số chỗ kể cả khi tham gia đồng thời.
  - Khi có chỗ trống, người chờ lâu nhất được thăng.
  - Người đã `joined` không tự rời trong khoảng giờ chốt hủy.
  - Tham gia lặp lại cho cùng kết quả.
- **Ưu tiên:** bắt buộc

### REQ-F-029 · CLB và buổi chơi · Hiển thị chia chi phí · bắt buộc · `[BUILT]`

- **Yêu cầu:** Hệ thống phải hiển thị phần tiền mỗi người phải trả của buổi chơi.
- **Nguồn:** `functions.md#BF-CLB-006`; quy tắc: `business-rules.md#BR-CLB-003`
- **Tiêu chí nghiệm thu:**
  - Ví dụ: 100.000 VND chia 3 người cho 34.000 VND mỗi người.
  - Hiển thị cả phần của mỗi người khi đủ chỗ.
  - Có `data-testid="cost"` trên phần tử chứa số tiền để kiểm thử tự động.
- **Ưu tiên:** bắt buộc

### REQ-F-030 · CLB và buổi chơi · Nhắc lịch buổi chơi · nên có · `[BUILT]`

- **Yêu cầu:** Hệ thống phải gửi thông báo nhắc 24 giờ và 2 giờ trước giờ chơi cho từng người tham gia.
- **Nguồn:** `functions.md#BF-CLB-007`; quy tắc: `business-rules.md#BR-CLB-006`
- **Tiêu chí nghiệm thu:**
  - Mỗi người nhận mỗi loại nhắc tối đa một lần cho mỗi buổi.
  - Buổi tạo trong khoảng nhắc nhận nhắc ở lần chạy đầu tiên.
- **Ưu tiên:** nên có
- **Ghi chú:** Tác vụ chạy mỗi 10 phút bằng pg_cron.

### REQ-F-031 · CLB và buổi chơi · Ghi kết quả trận · bắt buộc · `[BUILT]`

- **Yêu cầu:** Hệ thống phải cho người chơi trong buổi đã bắt đầu ghi tỉ số từng ván của một trận 1 đối 1 hoặc 2 đối 2.
- **Nguồn:** `functions.md#BF-CLB-008`; quy tắc: `business-rules.md#BR-CLB-007`
- **Tiêu chí nghiệm thu:**
  - Chỉ người tham gia buổi và là người chơi trong trận ghi được.
  - Ván không hợp lệ (ví dụ 21-20) bị từ chối; 30-29 hợp lệ.
  - Kết quả ban đầu ở trạng thái `pending`, chưa vào đầu vào rating.
- **Ưu tiên:** bắt buộc
- **Ghi chú:** Ghi kết quả chỉ có trên web (Q-003).

### REQ-F-032 · CLB và buổi chơi · Xác nhận hoặc phản đối kết quả · bắt buộc · `[BUILT]`

- **Yêu cầu:** Hệ thống phải cho đối thủ của người ghi xác nhận hoặc phản đối, và cho người ghi xóa kết quả chưa xác nhận.
- **Nguồn:** `functions.md#BF-CLB-009`; quy tắc: `business-rules.md#BR-CLB-008`
- **Tiêu chí nghiệm thu:**
  - Người ghi không tự xác nhận được kết quả của mình.
  - Chỉ kết quả `confirmed` xuất hiện ở `rating_input_matches`.
  - Người ghi xóa được kết quả `pending` và ghi lại.
- **Ưu tiên:** bắt buộc

### REQ-F-033 · Chat · Nhắn tin 1-1 · bắt buộc · `[BUILT]`

- **Yêu cầu:** Hệ thống phải cho hai người gửi văn bản (tối đa 2.000 ký tự) và ảnh cho nhau, nhận theo thời gian thực.
- **Nguồn:** `functions.md#BF-CHT-001`; quy tắc: `business-rules.md#BR-CHT-001`, `business-rules.md#BR-PLT-003`, `business-rules.md#BR-PLT-004`
- **Tiêu chí nghiệm thu:**
  - Mỗi cặp người có đúng một hội thoại.
  - Tin tới người nhận không cần tải lại trong dưới 2 giây (đo web-web 811 và 820 ms).
  - Quá 30 tin mỗi phút bị từ chối với lỗi giới hạn tốc độ.
  - Gửi lại cùng mã client không tạo tin trùng.
  - Ảnh chỉ hai thành viên của hội thoại xem được (private bucket, đường dẫn có thời hạn 1 giờ).
- **Ưu tiên:** bắt buộc
- **Ghi chú:** Gửi tin trên mobile từng lỗi (D4); đã xác nhận trên simulator ở ITA-43.

### REQ-F-034 · Chat · Trạng thái đọc và số chưa đọc · bắt buộc · `[BUILT]`

- **Yêu cầu:** Hệ thống phải lưu vị trí đã đọc phía máy chủ, hiển thị số chưa đọc ở hộp thư và huy hiệu, và vị trí đọc của đối phương.
- **Nguồn:** `functions.md#BF-CHT-002`; quy tắc: `business-rules.md#BR-CHT-001`
- **Tiêu chí nghiệm thu:**
  - Mở hội thoại đặt vị trí đọc và số chưa đọc ở mọi thiết bị khác của người dùng cập nhật.
  - Số chưa đọc hiển thị `99+` khi vượt 99.
- **Ưu tiên:** bắt buộc
- **Ghi chú:** Hộp thư web từng lỗi (D2), đã sửa ở ITA-42.

### REQ-F-035 · Chat · Gửi tin khi mất mạng · nên có · `[BUILT]`

- **Yêu cầu:** Hệ thống phải xếp hàng tin văn bản khi mất mạng, gửi lại khi có mạng và giữ đúng thứ tự.
- **Nguồn:** `functions.md#BF-CHT-003`; quy tắc: `business-rules.md#BR-CHT-001`
- **Tiêu chí nghiệm thu:**
  - Tin xếp hàng hiển thị mờ kèm "sẽ thử lại".
  - Tin cũ gửi lại không bị tin mới vượt lên.
  - Tin bị từ chối vĩnh viễn (bị chặn, không hợp lệ) bị bỏ và hiển thị lỗi.
  - Ảnh cần có mạng để tải lên; chỉ văn bản được xếp hàng.
- **Ưu tiên:** nên có

### REQ-F-036 · Chat · Chặn và báo cáo từ hội thoại · bắt buộc · `[BUILT]`

- **Yêu cầu:** Hệ thống phải cho người dùng chặn và báo cáo ngay trong hội thoại.
- **Nguồn:** `functions.md#BF-CHT-004`; quy tắc: `business-rules.md#BR-PLT-003`, `business-rules.md#BR-PLT-005`
- **Tiêu chí nghiệm thu:**
  - Báo cáo hội thoại tạo `reports` với `target_type = conversation`.
  - Khi báo cáo còn mở, kiểm duyệt viên đọc được hội thoại và ảnh của nó.
- **Ưu tiên:** bắt buộc

### REQ-F-037 · Chat · Lưu trữ và xóa tin cũ · nên có · `[PARTIAL]`

- **Yêu cầu:** Hệ thống phải xóa tin quá 365 ngày, trừ hội thoại đang có báo cáo mở.
- **Nguồn:** `functions.md#BF-CHT-005`; quy tắc: `business-rules.md#BR-CHT-002`
- **Tiêu chí nghiệm thu:**
  - Tác vụ hằng đêm lúc 03:17 xóa tin quá 365 ngày.
  - Hội thoại có báo cáo mở không bị xóa.
  - Đường dẫn ảnh của tin bị xóa được đưa vào hàng đợi dọn ảnh.
- **Ưu tiên:** nên có
- **Ghi chú:** Còn thiếu: tác vụ nền dọn ảnh khỏi kho lưu trữ (Q-007, A-009 đã chốt: làm trước khi ra công khai).

### REQ-F-038 · Sân và đánh giá · Duyệt sân trên bản đồ và danh sách · bắt buộc · `[BUILT]`

- **Yêu cầu:** Hệ thống phải hiển thị sân trên bản đồ và danh sách, lọc theo tỉnh, quận, giá, đang mở cửa và tên.
- **Nguồn:** `functions.md#BF-CRT-001`; quy tắc: `business-rules.md#BR-CRT-003`
- **Tiêu chí nghiệm thu:**
  - Bản đồ hiển thị tile OpenStreetMap kèm ghi nguồn; không cần khóa.
  - Dữ liệu seed: 33 sân Hà Nội và 35 sân TP.HCM (tổng 68) hiện đúng số lượng trên bản đồ.
  - Chọn tỉnh và quận thu hẹp danh sách và các ghim; bộ lọc giá và "đang mở cửa" thay đổi số lượng.
  - Khi bản đồ không tải được, danh sách vẫn dùng được.
- **Ưu tiên:** bắt buộc
- **Ghi chú:** Mobile dùng `react-native-maps`; kiểm tra thủ công trên Expo Go còn chờ (docs/court-map.md).

### REQ-F-039 · Sân và đánh giá · Xem chi tiết sân và liên hệ · bắt buộc · `[BUILT]`

- **Yêu cầu:** Hệ thống phải hiển thị thông tin sân và các nút gọi điện, Zalo.
- **Nguồn:** `functions.md#BF-CRT-002`; quy tắc: `business-rules.md#BR-CRT-003`
- **Tiêu chí nghiệm thu:**
  - Trang sân hiển thị địa chỉ, giá, giờ mở cửa, điểm trung bình và đánh giá.
  - Nút gọi mở `tel:<số>`; nút Zalo mở `https://zalo.me/<số>`.
- **Ưu tiên:** bắt buộc

### REQ-F-040 · Sân và đánh giá · Đánh giá sân · bắt buộc · `[BUILT]`

- **Yêu cầu:** Hệ thống phải cho người dùng viết, sửa, xóa đánh giá của mình cho sân đã xuất bản.
- **Nguồn:** `functions.md#BF-CRT-003`; quy tắc: `business-rules.md#BR-CRT-001`, `business-rules.md#BR-PLT-005`
- **Tiêu chí nghiệm thu:**
  - Đánh giá 1 đến 5 sao; nhận xét tối đa 2.000 ký tự; tối đa 3 ảnh.
  - Một người chỉ có một đánh giá cho một sân; gửi lần hai là sửa.
  - Điểm trung bình và số đánh giá của sân cập nhật theo thêm, sửa, xóa.
  - Đánh giá bị ẩn hoặc gỡ biến mất với người khác trừ tác giả.
- **Ưu tiên:** bắt buộc

### REQ-F-041 · Sân và đánh giá · Đề xuất sân mới · nên có · `[BUILT]`

- **Yêu cầu:** Hệ thống phải cho người dùng gửi đề xuất sân.
- **Nguồn:** `functions.md#BF-CRT-004`; quy tắc: `business-rules.md#BR-CRT-002`
- **Tiêu chí nghiệm thu:**
  - Đề xuất chỉ người gửi và admin đọc được.
  - Đề xuất xuất hiện ở `/admin/court-submissions`.
- **Ưu tiên:** nên có

### REQ-F-042 · Sân và đánh giá · Quản trị dữ liệu sân · bắt buộc · `[BUILT]`

- **Yêu cầu:** Hệ thống phải cho admin thêm, sửa, xuất bản sân và duyệt hoặc từ chối đề xuất.
- **Nguồn:** `functions.md#BF-CRT-005`; quy tắc: `business-rules.md#BR-CRT-002`
- **Tiêu chí nghiệm thu:**
  - Chỉ admin truy cập `/admin/courts` và `/admin/court-submissions`.
  - Duyệt đề xuất tạo sân nháp; sân chỉ hiện công khai sau khi admin xuất bản.
  - Thêm sân gần trùng sân có sẵn hiển thị cảnh báo trùng.
- **Ưu tiên:** bắt buộc
- **Ghi chú:** Importer CSV không làm (Q-012).

### REQ-F-043 · Giải đấu và xếp hạng · Tạo và quản lý giải đấu · bắt buộc · `[BUILT]`

- **Yêu cầu:** Hệ thống phải cho người dùng (hoặc quản trị CLB) tạo giải với thể thức, kiểu bảng, khoảng trình độ, số đăng ký, ngày, sân tùy chọn; mở đăng ký, sửa và hủy.
- **Nguồn:** `functions.md#BF-TRN-001`; quy tắc: `business-rules.md#BR-TRN-001`
- **Tiêu chí nghiệm thu:**
  - Số đăng ký từ 4 đến 64; trình độ từ 1 đến 7.
  - Bản nháp chỉ người tổ chức thấy.
  - Không giảm số đăng ký tối đa xuống dưới số đã đăng ký.
- **Ưu tiên:** bắt buộc
- **Ghi chú:** Tạo và sửa giải chỉ có trên web (Q-003).

### REQ-F-044 · Giải đấu và xếp hạng · Đăng ký giải · bắt buộc · `[BUILT]`

- **Yêu cầu:** Hệ thống phải cho người chơi đăng ký đơn hoặc theo cặp (mời đồng đội phải chấp nhận), và rút lui.
- **Nguồn:** `functions.md#BF-TRN-002`; quy tắc: `business-rules.md#BR-TRN-001`
- **Tiêu chí nghiệm thu:**
  - Đăng ký đôi ở trạng thái `invited` đến khi đồng đội chấp nhận, rồi thành `pending`.
  - Trạng thái đăng ký: `invited`, `pending`, `approved`, `rejected`, `withdrawn`.
  - Đăng ký chờ chỉ người trong đăng ký và người tổ chức thấy.
- **Ưu tiên:** bắt buộc

### REQ-F-045 · Giải đấu và xếp hạng · Duyệt đăng ký · bắt buộc · `[BUILT]`

- **Yêu cầu:** Hệ thống phải cho người tổ chức duyệt hoặc từ chối đăng ký.
- **Nguồn:** `functions.md#BF-TRN-003`; quy tắc: `business-rules.md#BR-TRN-001`
- **Tiêu chí nghiệm thu:**
  - Người đăng ký nhận thông báo kết quả duyệt.
- **Ưu tiên:** bắt buộc

### REQ-F-046 · Giải đấu và xếp hạng · Sinh bảng đấu và bắt đầu giải · bắt buộc · `[BUILT]`

- **Yêu cầu:** Hệ thống phải sinh bảng theo hạt giống cho kiểu vòng bảng rồi loại trực tiếp hoặc loại trực tiếp, và bắt đầu giải.
- **Nguồn:** `functions.md#BF-TRN-004`; quy tắc: `business-rules.md#BR-TRN-002`, `business-rules.md#BR-TRN-001`
- **Tiêu chí nghiệm thu:**
  - Bảng sinh ra đúng cho 5, 8, 12, 16 đăng ký (kiểm thử đơn vị); 12 đăng ký cho 3 bảng, 6 người đi tiếp, 2 miễn vòng 1.
  - Hạt giống xếp theo rating, rồi trình độ, rồi thời điểm đăng ký.
  - Bảng lưu phải khớp tập đăng ký đã duyệt, nếu không bị từ chối.
  - Không sinh lại bảng sau khi giải bắt đầu.
- **Ưu tiên:** bắt buộc
- **Ghi chú:** Hạng ba, bỏ cuộc, sinh lại bảng: không có (Q-013).

### REQ-F-047 · Giải đấu và xếp hạng · Nhập điểm trận giải · bắt buộc · `[BUILT]`

- **Yêu cầu:** Hệ thống phải cho một người của một đội nhập điểm, đội kia xác nhận hoặc phản đối, và tự đẩy kết quả đi tiếp.
- **Nguồn:** `functions.md#BF-TRN-005`; quy tắc: `business-rules.md#BR-TRN-003`, `business-rules.md#BR-CLB-007`
- **Tiêu chí nghiệm thu:**
  - Điểm không hợp lệ (ví dụ 21-20, hơn hai ván thắng) bị từ chối.
  - Người nhập sửa được đến khi đối thủ phản hồi.
  - Xác nhận ghi người thắng, đưa trận vào kết quả (đầu vào rating), đưa người thắng sang trận kế.
  - Khi trận cuối bảng được xác nhận, người đi tiếp được điền; sau chung kết đặt nhà vô địch và giải `finished`.
- **Ưu tiên:** bắt buộc

### REQ-F-048 · Giải đấu và xếp hạng · Giải quyết tranh chấp điểm · bắt buộc · `[BUILT]`

- **Yêu cầu:** Hệ thống phải chuyển điểm bị phản đối tới người tổ chức để đặt điểm cuối.
- **Nguồn:** `functions.md#BF-TRN-006`; quy tắc: `business-rules.md#BR-TRN-003`
- **Tiêu chí nghiệm thu:**
  - Trận ở trạng thái `disputed` chỉ người tổ chức đặt được điểm cuối.
  - Người chơi liên quan nhận thông báo khi tranh chấp được giải quyết.
- **Ưu tiên:** bắt buộc
- **Ghi chú:** Chỉ có trên web (Q-003).

### REQ-F-049 · Giải đấu và xếp hạng · Hiển thị kết quả và nhà vô địch · bắt buộc · `[BUILT]`

- **Yêu cầu:** Hệ thống phải hiển thị bảng đấu, bảng xếp hạng từng bảng, kết quả các trận và nhà vô địch.
- **Nguồn:** `functions.md#BF-TRN-007`; quy tắc: `business-rules.md#BR-TRN-002`
- **Tiêu chí nghiệm thu:**
  - Giải đã kết thúc hiển thị nhà vô địch và toàn bộ bảng.
  - Giải đang diễn ra hiển thị bảng trực tiếp với trạng thái từng trận.
  - Giải đang mở đăng ký cho phép đăng ký.
- **Ưu tiên:** bắt buộc
- **Ghi chú:** Seed: Hà Nội Open 2026 (kết thúc), Sài Gòn Mùa Mưa Cup (đang diễn ra), Cầu Giấy Doubles Open (mở đăng ký).

### REQ-F-050 · Giải đấu và xếp hạng · Tính rating Glicko-2 · bắt buộc · `[BUILT]`

- **Yêu cầu:** Hệ thống phải tính rating từ các trận đã xác nhận (buổi chơi và giải đấu) theo Glicko-2, đơn và đôi tách riêng.
- **Nguồn:** `functions.md#BF-TRN-008`; quy tắc: `business-rules.md#BR-TRN-004`, `business-rules.md#BR-CLB-008`
- **Tiêu chí nghiệm thu:**
  - Cài đặt SQL và TypeScript đều tái tạo ví dụ của Glickman.
  - Chạy lại tính từ đầu cho kết quả giống hệt.
  - Chỉ trận đã xác nhận có kết quả rõ ràng 1 đối 1 hoặc 2 đối 2 được tính.
  - Rating thay đổi sau khi một trận được xác nhận.
- **Ưu tiên:** bắt buộc
- **Ghi chú:** Chỉ ghi qua hàm tính lại; client không ghi được.

### REQ-F-051 · Giải đấu và xếp hạng · Xem bảng xếp hạng · bắt buộc · `[BUILT]`

- **Yêu cầu:** Hệ thống phải hiển thị bảng xếp hạng lọc theo thành phố, nhóm trình độ, đơn hoặc đôi.
- **Nguồn:** `functions.md#BF-TRN-009`; quy tắc: `business-rules.md#BR-TRN-005`, `business-rules.md#BR-PLT-003`
- **Tiêu chí nghiệm thu:**
  - Chỉ người có ít nhất 5 trận đã xác nhận ở thể thức đó được xếp hạng.
  - Mỗi trang 20 dòng.
  - Người ẩn hoặc có quan hệ chặn với người xem không hiện.
- **Ưu tiên:** bắt buộc

### REQ-F-052 · Giải đấu và xếp hạng · Hiển thị rating trên hồ sơ · nên có · `[BUILT]`

- **Yêu cầu:** Hệ thống phải hiển thị rating, hạng thành phố, lịch sử và trận đã tính gần đây trên hồ sơ.
- **Nguồn:** `functions.md#BF-TRN-010`; quy tắc: `business-rules.md#BR-TRN-005`
- **Tiêu chí nghiệm thu:**
  - Mỗi thể thức có trận hiển thị một dòng tóm tắt.
  - Hạng thành phố để trống khi còn tạm thời (dưới 5 trận).
  - Biểu đồ lịch sử hiển thị tối đa 30 điểm, cũ nhất trước.
- **Ưu tiên:** nên có

### REQ-F-053 · Đặt sân và thanh toán · Xem lịch trống và giá của sân · bắt buộc · `[PLANNED]`

- **Yêu cầu:** Hệ thống phải hiển thị slot còn trống và giá do chủ sân công bố cho từng sân.
- **Nguồn:** `functions.md#BF-BKG-001`; quy tắc: `business-rules.md#BR-BKG-001`
- **Tiêu chí nghiệm thu:**
  - Slot đã có đặt chỗ hiệu lực không hiển thị là trống.
  - Giá hiển thị theo VND.
- **Ưu tiên:** bắt buộc
- **Ghi chú:** Chưa xây (R3).

### REQ-F-054 · Đặt sân và thanh toán · Đặt sân · bắt buộc · `[PLANNED]`

- **Yêu cầu:** Hệ thống phải cho người chơi giữ chỗ rồi xác nhận đặt một slot, và không bao giờ đặt trùng.
- **Nguồn:** `functions.md#BF-BKG-002`; quy tắc: `business-rules.md#BR-BKG-001`, `business-rules.md#BR-BKG-002`
- **Tiêu chí nghiệm thu:**
  - Hai người đặt cùng slot đồng thời: đúng một người thành công.
  - Giữ chỗ hết hạn thì slot trống lại (giữ chỗ 10 phút, Q-001).
  - Người đặt và chủ sân nhận thông báo.
- **Ưu tiên:** bắt buộc
- **Ghi chú:** Chưa xây (R3).

### REQ-F-055 · Đặt sân và thanh toán · Hủy đặt sân · bắt buộc · `[PLANNED]`

- **Yêu cầu:** Hệ thống phải cho người đặt hủy trong điều kiện cho phép và trả slot về trống.
- **Nguồn:** `functions.md#BF-BKG-003`; quy tắc: `business-rules.md#BR-BKG-002`
- **Tiêu chí nghiệm thu:**
  - Hủy đúng hạn trả slot về trống.
  - Hủy miễn phí đến 24 giờ trước giờ chơi; hủy muộn mất cọc (Q-001).
- **Ưu tiên:** bắt buộc
- **Ghi chú:** Chưa xây (R3).

### REQ-F-056 · Đặt sân và thanh toán · Chủ sân quản lý lịch và giá · bắt buộc · `[PLANNED]`

- **Yêu cầu:** Hệ thống phải cho chủ sân công bố slot và giá, và xem các đặt chỗ của sân mình.
- **Nguồn:** `functions.md#BF-BKG-004`; quy tắc: `business-rules.md#BR-BKG-001`
- **Tiêu chí nghiệm thu:**
  - Chỉ chủ sân của sân đó (và admin) sửa được slot và giá.
  - Chủ sân xem được danh sách đặt chỗ của sân mình, không thấy sân khác.
- **Ưu tiên:** bắt buộc
- **Ghi chú:** Chưa xây (R3). Mô hình chủ sân đã chốt: Q-006, A-005.

### REQ-F-057 · Đặt sân và thanh toán · Trả tại sân hoặc chuyển khoản VietQR · bắt buộc · `[PLANNED]`

- **Yêu cầu:** Hệ thống phải cho người đặt chọn trả tại sân hoặc chuyển khoản thẳng tài khoản sân; chế độ VietQR ở phase này là mock.
- **Nguồn:** `functions.md#BF-BKG-005`; quy tắc: `business-rules.md#BR-BKG-003`
- **Tiêu chí nghiệm thu:**
  - Đặt sân chọn trả tại sân được xác nhận mà không cần thanh toán online.
  - Hiển thị mã VietQR mock cho tài khoản sân.
- **Ưu tiên:** bắt buộc
- **Ghi chú:** Chưa xây (R3). Là phương án dự phòng của strategy.

### REQ-F-058 · Đặt sân và thanh toán · Thanh toán online (mock) · nên có · `[PLANNED]`

- **Yêu cầu:** Hệ thống phải cho người đặt trả cọc hoặc toàn bộ qua trang checkout sandbox với kết quả thành công, thất bại hoặc hủy, xử lý webhook idempotent.
- **Nguồn:** `functions.md#BF-BKG-006`; quy tắc: `business-rules.md#BR-BKG-003`
- **Tiêu chí nghiệm thu:**
  - Chọn thành công đánh dấu đã thanh toán; thất bại và hủy giữ nguyên trạng thái chưa thanh toán.
  - Gửi webhook hai lần không ghi nhận thanh toán hai lần.
  - Không có giao dịch hay tài khoản thanh toán thật nào được dùng.
- **Ưu tiên:** nên có
- **Ghi chú:** Chưa xây (R3). Cọc 30% hoặc trả toàn bộ, người chơi chọn: Q-002.

### REQ-F-059 · Đặt sân và thanh toán · Hoàn tiền khi hủy (mock) · nên có · `[PLANNED]`

- **Yêu cầu:** Hệ thống phải hoàn tiền mock khi hủy theo chính sách hủy.
- **Nguồn:** `functions.md#BF-BKG-007`; quy tắc: `business-rules.md#BR-BKG-003`
- **Tiêu chí nghiệm thu:**
  - Hủy đơn đã thanh toán tạo một giao dịch hoàn tiền mock.
  - Hoàn theo mốc thời gian hủy (Q-002).
- **Ưu tiên:** nên có
- **Ghi chú:** Chưa xây (R3).

### REQ-F-060 · Đặt sân và thanh toán · Đối soát thanh toán · có thể · `[PLANNED]`

- **Yêu cầu:** Hệ thống phải cho chủ sân và admin xem đối soát các giao dịch.
- **Nguồn:** `functions.md#BF-BKG-008`; quy tắc: `business-rules.md#BR-BKG-003`
- **Tiêu chí nghiệm thu:**
  - Chủ sân chỉ thấy giao dịch của sân mình; admin thấy tất cả.
  - Tổng các giao dịch khớp với các đặt chỗ đã thanh toán.
- **Ưu tiên:** có thể
- **Ghi chú:** Chưa xây (R3).

## 3. Yêu cầu màn hình (SCR)

> Mức yêu cầu: màn hình cần có và vai trò. Chi tiết bố cục thuộc `05-design/` (chưa làm trong ITA-65). Cột Nền tảng ghi hiện trạng.

| ID     | Màn hình                          | Vai trò / mục đích                                            | Actor                     | Liên quan REQ-F                                       | Nền tảng                           |
| ------ | --------------------------------- | ------------------------------------------------------------- | ------------------------- | ----------------------------------------------------- | ---------------------------------- |
| SCR-01 | Đăng nhập                         | Nhập email và mật khẩu                                        | Người chơi                | REQ-F-002                                             | Web, Mobile                        |
| SCR-02 | Đăng ký                           | Tạo tài khoản                                                 | Người chơi                | REQ-F-001                                             | Web, Mobile                        |
| SCR-03 | Quên và đặt lại mật khẩu          | Lấy lại quyền truy cập                                        | Người chơi                | REQ-F-002                                             | Web, Mobile                        |
| SCR-04 | Onboarding                        | Nhập trình độ và khu vực                                      | Người chơi                | REQ-F-010                                             | Web, Mobile                        |
| SCR-05 | Hồ sơ của tôi và cài đặt          | Sửa hồ sơ, quyền riêng tư, ngôn ngữ, tìm bạn, xóa tài khoản   | Người chơi                | REQ-F-003, REQ-F-009, REQ-F-011, REQ-F-012, REQ-F-020 | Web, Mobile                        |
| SCR-06 | Hồ sơ người chơi                  | Xem hồ sơ, rating, theo dõi, nhắn tin, mời, báo cáo, chặn     | Người chơi                | REQ-F-005, REQ-F-006, REQ-F-013, REQ-F-014, REQ-F-052 | Web, Mobile                        |
| SCR-07 | Bảng tin                          | Xem và đăng bài, bình luận, thích                             | Người chơi                | REQ-F-015 đến REQ-F-019                               | Web, Mobile                        |
| SCR-08 | Tìm bạn chơi                      | Tìm người, lọc, gửi và quản lý lời mời                        | Người chơi                | REQ-F-020 đến REQ-F-023                               | Web, Mobile                        |
| SCR-09 | Danh sách CLB                     | Duyệt CLB, tạo CLB                                            | Người chơi, Chủ CLB       | REQ-F-024, REQ-F-025                                  | Web, Mobile (không tạo)            |
| SCR-10 | Chi tiết CLB                      | Thành viên, vai trò, buổi chơi của CLB                        | Người chơi, Chủ CLB       | REQ-F-025, REQ-F-026                                  | Web, Mobile (xem)                  |
| SCR-11 | Chi tiết buổi chơi                | Tham gia, hàng chờ, chia chi phí, ghi và xác nhận kết quả     | Người chơi, Chủ CLB       | REQ-F-027 đến REQ-F-032                               | Web, Mobile (không tạo, không ghi) |
| SCR-12 | Hộp thư chat                      | Danh sách hội thoại, số chưa đọc                              | Người chơi                | REQ-F-033, REQ-F-034                                  | Web, Mobile                        |
| SCR-13 | Hội thoại                         | Gửi văn bản và ảnh, chặn, báo cáo                             | Người chơi                | REQ-F-033 đến REQ-F-037                               | Web, Mobile                        |
| SCR-14 | Thông báo                         | Hộp thông báo, đánh dấu đã đọc                                | Người chơi                | REQ-F-004                                             | Web, Mobile                        |
| SCR-15 | Sân (bản đồ và danh sách)         | Duyệt và lọc sân                                              | Người chơi                | REQ-F-038                                             | Web, Mobile                        |
| SCR-16 | Chi tiết sân                      | Thông tin, liên hệ, đánh giá                                  | Người chơi                | REQ-F-039, REQ-F-040                                  | Web, Mobile                        |
| SCR-17 | Đề xuất sân                       | Gửi đề xuất                                                   | Người chơi                | REQ-F-041                                             | Web, Mobile                        |
| SCR-18 | Danh sách giải đấu                | Duyệt giải, tạo giải                                          | Người chơi, Người tổ chức | REQ-F-043, REQ-F-049                                  | Web, Mobile (không tạo)            |
| SCR-19 | Chi tiết giải đấu                 | Đăng ký, bảng đấu, nhập và xác nhận điểm, tranh chấp, kết quả | Người chơi, Người tổ chức | REQ-F-044 đến REQ-F-049                               | Web, Mobile (tổ chức: web)         |
| SCR-20 | Bảng xếp hạng                     | Xem hạng theo thành phố, trình độ, thể thức                   | Người chơi                | REQ-F-050, REQ-F-051                                  | Web                                |
| SCR-21 | Quản trị: hàng đợi báo cáo        | Xử lý báo cáo                                                 | Kiểm duyệt viên           | REQ-F-007, REQ-F-008                                  | Web                                |
| SCR-22 | Quản trị: sân                     | Danh sách và biên tập sân                                     | Admin                     | REQ-F-042                                             | Web                                |
| SCR-23 | Quản trị: đề xuất sân             | Duyệt đề xuất                                                 | Admin                     | REQ-F-041, REQ-F-042                                  | Web                                |
| SCR-24 | Chọn slot và đặt sân (R3)         | Xem lịch trống, đặt, chọn cách thanh toán                     | Người chơi                | REQ-F-053, REQ-F-054, REQ-F-057                       | `[PLANNED]`                        |
| SCR-25 | Lịch sử đặt sân (R3)              | Xem và hủy đặt chỗ                                            | Người chơi                | REQ-F-055                                             | `[PLANNED]`                        |
| SCR-26 | Checkout sandbox (R3)             | Chọn kết quả thanh toán mock                                  | Người chơi                | REQ-F-058, REQ-F-059                                  | `[PLANNED]`                        |
| SCR-27 | Chủ sân: lịch, giá, đối soát (R3) | Quản lý slot, xem đặt chỗ và đối soát                         | Chủ sân, Admin            | REQ-F-056, REQ-F-060                                  | `[PLANNED]`                        |

Ghi chú: SCR-01 đến SCR-03 thuộc nhóm đăng nhập (route `(auth)`). Hồ sơ của tôi và cài đặt trên web nằm ở `/profile`. Mobile không có SCR-20 (bảng xếp hạng) và các màn quản trị SCR-21 đến SCR-23. Hành động chặn, báo cáo, mời chơi nằm trong SCR-06, SCR-08, SCR-13.

**Chuyển màn hình chính:**

```mermaid
flowchart LR
    S1[SCR-01 Đăng nhập] --> S4[SCR-04 Onboarding]
    S4 --> S7[SCR-07 Bảng tin]
    S7 --> S6[SCR-06 Hồ sơ người chơi]
    S7 --> S8[SCR-08 Tìm bạn]
    S8 --> S11[SCR-11 Buổi chơi]
    S9[SCR-09 CLB] --> S10[SCR-10 Chi tiết CLB] --> S11
    S6 --> S13[SCR-13 Hội thoại]
    S12[SCR-12 Hộp thư] --> S13
    S15[SCR-15 Sân] --> S16[SCR-16 Chi tiết sân]
    S18[SCR-18 Giải đấu] --> S19[SCR-19 Chi tiết giải]
    S19 --> S20[SCR-20 Xếp hạng]
    S16 -.R3.-> S24[SCR-24 Đặt sân] -.-> S26[SCR-26 Checkout sandbox]
```

## 4. Yêu cầu biểu mẫu và báo cáo (RPT)

- Không có biểu mẫu in hay báo cáo xuất file trong phạm vi hiện tại. Màn đối soát của R3 (SCR-27) là màn hình, không phải báo cáo in. `[INFERRED]`

## 5. Yêu cầu giao diện ngoài (IF)

| ID    | Hệ thống ngoài                                 | Dữ liệu trao đổi                          | Chiều     | Phương thức          | Liên quan REQ-F      |
| ----- | ---------------------------------------------- | ----------------------------------------- | --------- | -------------------- | -------------------- |
| IF-01 | Tile bản đồ OpenStreetMap                      | Ảnh bản đồ (raster tile)                  | nhận về   | HTTP                 | REQ-F-038            |
| IF-02 | Hộp thư local (Mailpit)                        | Email xác nhận và đặt lại mật khẩu        | gửi đi    | SMTP local           | REQ-F-001, REQ-F-002 |
| IF-03 | Nhà cung cấp thanh toán mock (PaymentProvider) | Yêu cầu thanh toán, webhook kết quả       | hai chiều | HTTP, webhook        | REQ-F-058, REQ-F-059 |
| IF-04 | Ứng dụng gọi điện và Zalo                      | Liên kết `tel:` và `https://zalo.me/<số>` | gửi đi    | Liên kết mở ứng dụng | REQ-F-039            |

Nhà cung cấp tile có thể đổi bằng biến `NEXT_PUBLIC_MAP_TILE_URL` và `EXPO_PUBLIC_MAP_TILE_URL` mà không đổi mã.

## 6. Yêu cầu dữ liệu (conceptual)

- **Thực thể chính:** Người dùng và Hồ sơ, Bài viết, Bình luận, Lượt thích, Theo dõi, Chặn, Báo cáo, Thông báo, Lời mời chơi, Lịch rảnh, CLB, Thành viên CLB, Buổi chơi, Người tham gia, Trận, Ván, Hội thoại, Tin nhắn, Sân, Đánh giá sân, Đề xuất sân, Giải đấu, Đăng ký giải, Trận giải, Rating, Lịch sử rating, Đặt sân và Thanh toán (R3, chưa có).
- **Yêu cầu lưu vết:** nhật ký hành động kiểm duyệt giữ khi xóa tài khoản; tin nhắn giữ 365 ngày.
- **Ràng buộc dữ liệu:** xem các `BR-xxx` (một đánh giá mỗi người mỗi sân, một hội thoại mỗi cặp, đúng một chủ mỗi CLB, số người không vượt số chỗ).

```mermaid
erDiagram
    NGUOI_DUNG ||--|| HO_SO : co
    NGUOI_DUNG ||--o{ BAI_VIET : dang
    BAI_VIET ||--o{ BINH_LUAN : co
    BAI_VIET ||--o{ LUOT_THICH : co
    NGUOI_DUNG ||--o{ THEO_DOI : theo
    NGUOI_DUNG ||--o{ LOI_MOI_CHOI : gui_nhan
    NGUOI_DUNG ||--o{ THANH_VIEN_CLB : la
    CLB ||--o{ THANH_VIEN_CLB : gom
    CLB ||--o{ BUOI_CHOI : to_chuc
    BUOI_CHOI ||--o{ NGUOI_THAM_GIA : co
    BUOI_CHOI ||--o{ TRAN : ghi_nhan
    TRAN ||--o{ VAN : gom
    NGUOI_DUNG ||--o{ HOI_THOAI : thuoc
    HOI_THOAI ||--o{ TIN_NHAN : chua
    SAN ||--o{ DANH_GIA_SAN : nhan
    SAN ||--o{ BUOI_CHOI : dien_ra_tai
    GIAI_DAU ||--o{ DANG_KY_GIAI : co
    GIAI_DAU ||--o{ TRAN_GIAI : gom
    TRAN_GIAI ||--|| TRAN : ghi_vao
    NGUOI_DUNG ||--o{ RATING : co
    RATING ||--o{ LICH_SU_RATING : luu
    SAN ||--o{ DAT_SAN : nhan
    NGUOI_DUNG ||--o{ DAT_SAN : dat
    DAT_SAN ||--o{ THANH_TOAN : co
```

Mô hình khái niệm đầy đủ và bảng logic thuộc `conceptual-model.md` và `05-design/data-model.md` (chưa làm trong ITA-65; mã hiện tại: `supabase/migrations/`). Thực thể `DAT_SAN` và `THANH_TOAN` là `[PLANNED]`.

## 7. Yêu cầu phi chức năng (REQ-N)

### REQ-N-001 · Hiệu năng · Tải trang đầu bảng tin · bắt buộc

- **Yêu cầu:** Trang đầu của tab bảng tin phản hồi nhanh ở dữ liệu seed.
- **Nguồn:** S4:feed.md#Feed-query
- **Tiêu chí nghiệm thu:**
  - Với 1.002 bài seed, trang đầu `feed_posts('following')` chạy dưới 1 giây (đo local: khoảng 4 ms trong cơ sở dữ liệu).
- **Ưu tiên:** bắt buộc

### REQ-N-002 · Hiệu năng · Truy vấn tìm bạn · bắt buộc

- **Yêu cầu:** Truy vấn tìm bạn đạt ngưỡng ở 10.000 hồ sơ.
- **Nguồn:** S3:scripts (bench-partners), commit 77e45a5
- **Tiêu chí nghiệm thu:**
  - p95 dưới 300 ms với 10.000 hồ sơ seed; đo local: p95 41,6 ms ở kịch bản xấu nhất. Chạy lại bằng `pnpm db:bench:partners`.
- **Ưu tiên:** bắt buộc

### REQ-N-003 · Hiệu năng · Độ trễ realtime · bắt buộc

- **Yêu cầu:** Tin nhắn và thông báo tới người nhận mà không cần tải lại.
- **Nguồn:** S4:chat.md, S5 flow 6b
- **Tiêu chí nghiệm thu:**
  - Người nhận web nhận tin trong dưới 2 giây từ lúc kết nối thành công (đo web-web: 811 và 820 ms).
- **Ưu tiên:** bắt buộc
- **Ghi chú:** Realtime đầu tiên ngay sau `db reset` có thể chậm; ngưỡng đo từ lúc SUBSCRIBED.

### REQ-N-004 · Bảo mật · Phân quyền ở tầng dữ liệu · bắt buộc

- **Yêu cầu:** Mọi bảng có chính sách truy cập theo dòng; client chỉ có quyền đọc, ghi qua hàm máy chủ.
- **Nguồn:** S2#§2, S4:chat.md, S4:tournaments.md
- **Tiêu chí nghiệm thu:**
  - Mọi bảng có RLS bật; bài kiểm tra pgTAP trong `supabase/tests/` đạt 0 lỗi.
  - Khóa service role không có trong mã client.
  - Ghi dữ liệu nghiệp vụ (tin nhắn, giải đấu, kết quả, rating) chỉ qua hàm `security definer`.
- **Ưu tiên:** bắt buộc
- **Ghi chú:** Chỉ vai trò `admin` và `moderator` truy cập màn quản trị.

### REQ-N-005 · Khả dụng và mở rộng · Tải và uptime của bản công khai · có thể

- **Yêu cầu:** Ngưỡng tải và uptime chưa có.
- **Nguồn:** S1#§7
- **Tiêu chí nghiệm thu:**
  - `[TBD]` (Q-011). Phase local không đo.
- **Ưu tiên:** có thể
- **Ghi chú:** Giả định A-013 đã chốt: phase local không đo tải.

### REQ-N-006 · Bảo mật · Xác thực và giới hạn tốc độ · bắt buộc

- **Yêu cầu:** Đăng nhập chống dò mật khẩu bằng giới hạn tốc độ.
- **Nguồn:** S4:README.md#Auth
- **Tiêu chí nghiệm thu:**
  - Đăng nhập và đăng ký tối đa 30 lần mỗi 5 phút mỗi IP; xác minh token 30 lần mỗi 5 phút; làm mới token 150 lần mỗi 5 phút.
  - Giới hạn email mỗi giờ nâng lên 1.000 ở local; mặc định của Supabase áp dụng ở dự án cloud.
- **Ưu tiên:** bắt buộc

### REQ-N-007 · Bảo mật · Riêng tư vị trí và dữ liệu riêng · bắt buộc

- **Yêu cầu:** Hệ thống không lưu vị trí chính xác và không trả cột riêng tư trực tiếp.
- **Nguồn:** S3:migrations/20261128000900_partners.sql, 20261128000700_player_profile.sql
- **Tiêu chí nghiệm thu:**
  - Cột điểm nhà không đọc được bởi vai trò client; kết quả tìm bạn không chứa tọa độ.
  - Hồ sơ đọc qua view có kiểm soát quyền riêng tư (xem REQ-F-012).
- **Ưu tiên:** bắt buộc

### REQ-N-008 · Môi trường · Song ngữ và định dạng · bắt buộc

- **Yêu cầu:** Mọi chuỗi giao diện có đủ vi và en, định dạng theo địa phương.
- **Nguồn:** S4:README.md#Adding-translations
- **Tiêu chí nghiệm thu:**
  - Bài kiểm tra khóa vi và en đạt 0 khóa thiếu hoặc thừa.
  - Không có chuỗi giao diện viết cứng trong mã.
  - `formatCurrencyVND(150000, "vi")` cho `150.000 ₫`.
- **Ưu tiên:** bắt buộc

### REQ-N-009 · Vận hành · Thời hạn xử lý báo cáo sau khi ra công khai · nên có

- **Yêu cầu:** Báo cáo vi phạm được xử lý nhanh; mọi hành động có nhật ký.
- **Nguồn:** S1#§4
- **Tiêu chí nghiệm thu:**
  - Báo cáo xử lý trong 24 giờ (chỉ áp dụng sau khi ra công khai, `[TBD]` người phụ trách: Q-015).
  - Mọi hành động kiểm duyệt có dòng nhật ký.
- **Ưu tiên:** nên có
- **Ghi chú:** Ở phase local không đo vì chưa có người vận hành.

### REQ-N-010 · Môi trường · Nền tảng chạy được · bắt buộc

- **Yêu cầu:** Hệ thống chạy trên máy của Ban.
- **Nguồn:** S2#§1, S4:README.md
- **Tiêu chí nghiệm thu:**
  - Web ở `http://localhost:3000` trên Chrome; mobile qua iOS Simulator hoặc Expo Go cùng Wi-Fi; Supabase local qua Docker (tối thiểu 3 GB RAM).
  - Android emulator và điện thoại thật: `[TBD]`, chưa kiểm (S5 mục 1).
  - Node 24, pnpm 12.23.0.
- **Ưu tiên:** bắt buộc

### REQ-N-011 · Vận hành và bảo trì · Kiểm chứng tự động · bắt buộc

- **Yêu cầu:** Một lệnh chứng minh kho mã khỏe.
- **Nguồn:** S4:ci.md
- **Tiêu chí nghiệm thu:**
  - `pnpm verify` (định dạng, lint, kiểm tra kiểu, kiểm thử, build) đạt.
  - `pnpm verify:db` (reset, pgTAP, kiểm tra kiểu sinh tự động không lỗi thời) đạt.
  - `pnpm db:reset` lặp lại cho cùng kết quả.
- **Ưu tiên:** bắt buộc
- **Ghi chú:** Workflow GitHub Actions chưa chạy vì kho chưa có remote.

### REQ-N-012 · Môi trường · Chi phí · bắt buộc

- **Yêu cầu:** Không phát sinh chi phí thật ở phase local.
- **Nguồn:** S6, S1#§7
- **Tiêu chí nghiệm thu:**
  - Không có dịch vụ trả phí hoặc tài khoản bên ngoài nào được dùng ở phase local.
  - Chi phí hạ tầng dự kiến khi công khai dưới 100 USD/tháng (35 đến 90 USD tùy đợt).
- **Ưu tiên:** bắt buộc
- **Ghi chú:** Hai tình huống có thể vượt 100 USD: bắt buộc tự host ở Việt Nam, bắt buộc OTP SMS khi tăng nhanh.

### REQ-N-013 · Khả dụng · Toàn vẹn dữ liệu khi truy cập đồng thời · bắt buộc

- **Yêu cầu:** Thao tác đồng thời không phá vỡ ràng buộc.
- **Nguồn:** S4:feed.md, S4:chat.md, S3:migrations/20261128001000_clubs_sessions.sql
- **Tiêu chí nghiệm thu:**
  - Tham gia buổi chơi đồng thời không vượt số chỗ.
  - Số lượt thích cộng đúng khi thích đồng thời.
  - Thứ tự tin nhắn theo `seq` trùng thứ tự commit trong một hội thoại.
- **Ưu tiên:** bắt buộc

### REQ-N-014 · Môi trường · Dữ liệu seed đầy đủ · bắt buộc

- **Yêu cầu:** Sau `pnpm db:reset` các tính năng test được ngay.
- **Nguồn:** S2#§1 mục 3, S4:README.md
- **Tiêu chí nghiệm thu:**
  - Có ít nhất 30 sân Hà Nội và 30 sân TP.HCM (hiện 68).
  - Có 7 tài khoản test, 30 người chơi seed, 6 CLB, buổi chơi, 3 giải đấu, đánh giá, hội thoại.
  - Tính năng R3 (đặt sân): dữ liệu seed `[TBD]`, chưa xây.
- **Ưu tiên:** bắt buộc

### REQ-N-015 · Vận hành · Độ ổn định mobile · có thể

- **Yêu cầu:** Tỉ lệ crash của app mobile.
- **Nguồn:** S1#§4
- **Tiêu chí nghiệm thu:**
  - Dưới 1% phiên bị crash khi ra công khai; `[TBD]` công cụ đo (Sentry loại khỏi phase này).
- **Ưu tiên:** có thể

## 8. Yêu cầu chuyển đổi và tích hợp

- Không áp dụng: dự án mới, không có hệ cũ và không có dữ liệu cần chuyển. Đối chiếu hệ hiện hành (CUR) và chuyển đổi (MIG) không có.

## 9. Đã chốt với Ban và còn chờ

Ban chấp nhận toàn bộ phương án đề xuất Q-001 đến Q-016 (2026-11-29); xem [qna.md](../01-wip/qna/qna.md) và [assumptions.md](../02-shared/assumptions.md).

- Đã chốt: Q-001, Q-002 (tham số đặt sân, thanh toán; A-004, A-007), Q-003 (A-002), Q-004 (A-006), Q-005 (A-001), Q-006 (A-005), Q-007 (A-009), Q-008 (A-010), Q-009 (A-011), Q-012 (A-012), Q-011 (A-013; ngưỡng `[TBD]` đến khi có kế hoạch hạ tầng công khai).
- Còn chờ: Q-010 (điều khoản, kiểm tra tuổi, dữ liệu cá nhân) chờ rà soát pháp lý của chủ sở hữu, giữ A-003 mở; không chặn phase 1.
- Quyết sau theo phương án đã chấp nhận: Q-015 (người kiểm duyệt khi công khai); Q-013, Q-014, Q-016 giữ hiện trạng ở phase này.

## Lịch sử

- 2026-11-28: tạo file (ITA-65), 60 REQ-F, 15 REQ-N, 27 SCR, 4 IF.
- 2026-11-29: ghi câu trả lời của Ban (ITA-66), đổi `[TBD]` Q-001/Q-002 thành giá trị đã chốt; phạm vi không đổi.
