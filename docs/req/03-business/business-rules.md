---
type: business-rule
title: "Danh mục quy tắc nghiệp vụ (Business rules): Badminton Social Network"
status: draft
updated: 2026-11-28
sources:
  [
    ../00-request/repo-pointer.md#S1,
    ../00-request/repo-pointer.md#S3,
    ../00-request/repo-pointer.md#S4,
  ]
---

# Business rules

> Quy tắc chạy ngầm trong sản phẩm, đã hiện thực hoặc đã lên kế hoạch. Nơi khác (SRS, thiết kế) trỏ `BR-xxx` lên đây. Mọi quy tắc `[PLANNED]` chưa có trong code. Tham số chưa có nguồn: `[TBD]`.

## Luật zone

- Mỗi quy tắc một khối: Nội dung, Áp dụng khi, Vì sao, Xuất xứ, Trạng thái.
- Nguồn chính của phần đã hiện thực là migration SQL (S3) và `docs/*.md` (S4). Khi migration và tài liệu lệch nhau, lấy migration.
- Không ghi "quy tắc áp ở đâu". Tìm bằng cách grep `BR-xxx`.

## Danh sách quy tắc

### BR-PLT-001 · Mật khẩu và thông báo lỗi đăng nhập · constraint

- **Nội dung:** Mật khẩu có ít nhất 8 ký tự. Form đặt lại mật khẩu không tiết lộ email đã đăng ký hay chưa; đăng ký bằng email đã có hiển thị cùng màn hình "kiểm tra email".
- **Áp dụng khi:** Đăng ký, đăng nhập, quên mật khẩu.
- **Vì sao:** Giảm rò rỉ thông tin tài khoản.
- **Xuất xứ:** S4:README.md#Auth
- **Trạng thái:** active

### BR-PLT-002 · Ngôn ngữ mặc định · constraint

- **Nội dung:** Ngôn ngữ chỉ là `vi` hoặc `en`. Giá trị khác `en` được coi là `vi`. Lần đầu dùng lấy theo ngôn ngữ trình duyệt hoặc thiết bị. Người đã đăng nhập: lựa chọn lưu vào hồ sơ và áp dụng lại khi đăng nhập.
- **Áp dụng khi:** Mọi màn hình.
- **Vì sao:** Việt Nam là thị trường chính; song ngữ từ đầu.
- **Xuất xứ:** S1#§2, S4:README.md#Adding-translations
- **Trạng thái:** active

### BR-PLT-003 · Chặn người dùng · constraint

- **Nội dung:** Khi A chặn B (hoặc B chặn A): hai bên không nhắn tin được, không thấy nội dung của nhau trong bảng tin, không thấy nhau trong tìm bạn, không nhận thông báo từ nhau; quan hệ theo dõi giữa hai bên bị xóa cả hai chiều. Lịch sử tin nhắn đã có vẫn đọc được.
- **Áp dụng khi:** Sau khi một bên chặn.
- **Vì sao:** Bảo vệ người dùng khỏi quấy rối.
- **Xuất xứ:** S4:safety.md, S4:chat.md, S4:feed.md, S3:migrations/20261128000700_player_profile.sql, 20261128000900_partners.sql
- **Trạng thái:** active

### BR-PLT-004 · Tài khoản bị cấm · constraint

- **Nội dung:** Tài khoản bị cấm không đăng nhập được, phiên hiện tại bị thu hồi, nội dung của họ không hiện cho người khác và họ không được nhắn tin hay bị nhắn tin.
- **Áp dụng khi:** Sau hành động `ban` của kiểm duyệt viên.
- **Vì sao:** Thực thi quyết định kiểm duyệt.
- **Xuất xứ:** S4:safety.md, S4:chat.md, S5 flow 8e
- **Trạng thái:** active

### BR-PLT-005 · Quyền kiểm duyệt và nhật ký · constraint

- **Nội dung:** Chỉ vai trò `moderator` hoặc `admin` được xử lý báo cáo. Mọi hành động (bỏ qua, ẩn, gỡ, cảnh cáo, cấm) ghi vào nhật ký `admin_actions`. Nội dung bị ẩn hoặc gỡ biến mất với mọi người trừ tác giả; kiểm duyệt viên thấy tất cả.
- **Áp dụng khi:** Xử lý hàng đợi báo cáo.
- **Vì sao:** Có trách nhiệm giải trình khi kiểm duyệt.
- **Xuất xứ:** S4:safety.md, S4:feed.md
- **Trạng thái:** active

### BR-PLT-006 · Lọc từ khóa chỉ gắn cờ · action-enabler

- **Nội dung:** Nếu nội dung (bài, bình luận, đánh giá) chứa từ trong danh sách từ khóa thì tạo một báo cáo mở không có người báo cáo (`auto-flag`); nội dung vẫn được đăng. So khớp không phân biệt hoa thường và dấu, nhận dạng viết lệch (leetspeak, lặp ký tự). Từ trở thành từ thông thường khi bỏ dấu chỉ khớp khi có đủ dấu.
- **Áp dụng khi:** Sau khi đăng hoặc sửa nội dung.
- **Vì sao:** Tăng hiệu quả kiểm duyệt mà không chặn nhầm người dùng.
- **Xuất xứ:** S4:feed.md#Reporting-and-the-keyword-filter
- **Trạng thái:** active

### BR-PLT-007 · Xóa tài khoản · action-enabler

- **Nội dung:** Khi người dùng xác nhận xóa (gõ `DELETE`): xóa tệp lưu trữ của họ, rồi xóa tài khoản; hồ sơ, thông báo, chặn, tùy chọn bị xóa theo. Báo cáo và nhật ký kiểm duyệt giữ lại nhưng bỏ liên kết tới người dùng.
- **Áp dụng khi:** Người dùng yêu cầu xóa.
- **Vì sao:** Quyền xóa dữ liệu cá nhân; giữ bằng chứng kiểm duyệt.
- **Xuất xứ:** S4:safety.md
- **Trạng thái:** active

### BR-PLT-008 · Thông báo không tự gửi và tôn trọng tùy chọn · constraint

- **Nội dung:** Không tạo thông báo cho chính người thực hiện hành động, giữa hai người đã chặn nhau, hoặc cho loại thông báo người nhận đã tắt.
- **Áp dụng khi:** Mọi sự kiện sinh thông báo.
- **Vì sao:** Tránh nhiễu và quấy rối.
- **Xuất xứ:** S4:safety.md
- **Trạng thái:** active

### BR-PRO-001 · Trình độ và phong cách chơi · constraint

- **Nội dung:** Trình độ là số nguyên từ 1 đến 7. Phong cách chơi thuộc `singles`, `doubles`, `mixed`. Tay thuận thuộc `right`, `left`, `both`. Giới thiệu tối đa 280 ký tự. Ý nghĩa mô tả của từng mức trình độ: `[TBD]` (xem Q-005).
- **Áp dụng khi:** Sửa hồ sơ.
- **Vì sao:** Dữ liệu chuẩn cho tìm bạn, buổi chơi, giải đấu.
- **Xuất xứ:** S3:migrations/20261128000700_player_profile.sql.
- **Trạng thái:** active

### BR-PRO-002 · Quyền riêng tư hồ sơ · constraint

- **Nội dung:** Hồ sơ có chế độ `public` (mặc định) hoặc `members`. Người chưa đăng nhập chỉ xem được hồ sơ `public`. Quận bị ẩn với người khác khi tắt `show_district`. Hồ sơ của tài khoản bị cấm hoặc có quan hệ chặn không hiển thị.
- **Áp dụng khi:** Người khác xem hồ sơ.
- **Vì sao:** Cho người dùng kiểm soát mức hiển thị.
- **Xuất xứ:** S3:migrations/20261128000700_player_profile.sql
- **Trạng thái:** active

### BR-PRO-003 · Ảnh đại diện · constraint

- **Nội dung:** Chỉ nhận JPEG, PNG, WebP tối đa 5 MB, lưu trong thư mục riêng của người dùng. Ảnh HEIC từ iPhone được chuyển sang JPEG trước khi tải lên.
- **Áp dụng khi:** Tải ảnh đại diện.
- **Vì sao:** Giới hạn dung lượng và định dạng.
- **Xuất xứ:** S3:migrations/20261128000700_player_profile.sql, S3:migrations/20261128000400_avatars_bucket.sql, S5 D5
- **Trạng thái:** active

### BR-FED-001 · Giới hạn bài viết và bình luận · constraint

- **Nội dung:** Bài có chữ tối đa 2.000 ký tự và tối đa 4 ảnh (5 MB, JPEG, PNG, WebP); phải có chữ hoặc ít nhất một ảnh. Bình luận tối đa 1.000 ký tự và chỉ một cấp (không trả lời bình luận của bình luận).
- **Áp dụng khi:** Đăng bài, bình luận.
- **Vì sao:** Giữ bảng tin gọn, dễ kiểm duyệt.
- **Xuất xứ:** S4:feed.md
- **Trạng thái:** active

### BR-FED-002 · Phạm vi bảng tin · computation

- **Nội dung:** Tab `following` gồm bài của mình và của người mình theo dõi. Tab `near` là bài có tỉnh trùng tỉnh trong hồ sơ người xem; tỉnh của bài được sao từ hồ sơ tác giả, client không tự đặt. Sắp xếp mới nhất trước, phân trang 20 bài mỗi trang (tối đa 50) theo con trỏ nên không trùng hay sót bài.
- **Áp dụng khi:** Xem bảng tin.
- **Vì sao:** Hiển thị nội dung liên quan nhất ở quy mô địa phương.
- **Xuất xứ:** S4:feed.md#Feed-query
- **Trạng thái:** active

### BR-FED-003 · Thích là idempotent · constraint

- **Nội dung:** Mỗi người chỉ thích một bài một lần; thích hai lần không làm tăng số đếm; nhiều người thích đồng thời đều được cộng đúng.
- **Áp dụng khi:** Thích bài.
- **Vì sao:** Số liệu chính xác.
- **Xuất xứ:** S4:feed.md
- **Trạng thái:** active

### BR-PTN-001 · Vị trí làm tròn và không lộ · constraint

- **Nội dung:** Vị trí nhà được làm tròn về lưới 0,01 độ (khoảng 1 km) trước khi lưu và không đọc được từ client. Kết quả tìm bạn chỉ hiện quận và khoảng cách làm tròn thành số km nguyên, tối thiểu 1 km. Nếu không chia sẻ GPS, dùng tâm các sân đã xuất bản của quận (hoặc tỉnh).
- **Áp dụng khi:** Đặt vị trí, tìm bạn.
- **Vì sao:** Bảo vệ riêng tư vị trí.
- **Xuất xứ:** S3:migrations/20261128000900_partners.sql
- **Trạng thái:** active

### BR-PTN-002 · Điều kiện kết quả tìm bạn · computation

- **Nội dung:** Chỉ trả về người đang bật khả năng bị tìm, không bị cấm, không có quan hệ chặn hai chiều, có điểm nhà và nằm trong bán kính tìm. Bán kính mặc định 10 km, giới hạn từ 1 đến 100 km. Sắp xếp gần nhất trước. Lọc thêm theo trình độ, phong cách, giờ rảnh (một khung cụ thể hoặc trùng với khung của mình).
- **Áp dụng khi:** Tìm bạn.
- **Vì sao:** Kết quả đúng người, đúng khu vực.
- **Xuất xứ:** S3:migrations/20261128000900_partners.sql
- **Trạng thái:** active

### BR-PTN-003 · Lời mời chơi · constraint

- **Nội dung:** Ghi chú tối đa 280 ký tự; không mời chính mình; mỗi cặp theo mỗi chiều chỉ có một lời mời đang mở. Trạng thái `pending`, `accepted`, `declined`, `cancelled`; quyền chuyển trạng thái: người nhận chấp nhận hoặc từ chối, người gửi hủy.
- **Áp dụng khi:** Gửi, phản hồi lời mời.
- **Vì sao:** Tránh spam lời mời.
- **Xuất xứ:** S3:migrations/20261128000900_partners.sql
- **Trạng thái:** active

### BR-CLB-001 · Vai trò và chính sách vào CLB · constraint

- **Nội dung:** Chính sách vào là `public` (vào thẳng, trạng thái `active`) hoặc `approval` (trạng thái `pending` chờ quản trị duyệt). Mỗi CLB có đúng một chủ (`owner`); chủ phải chuyển quyền trước khi rời. Quản trị viên xóa được thành viên thường, không xóa được chủ hay quản trị viên khác (chỉ chủ làm được).
- **Áp dụng khi:** Tạo, tham gia, rời, quản lý CLB.
- **Vì sao:** Phân quyền rõ ràng.
- **Xuất xứ:** S3:migrations/20261128001000_clubs_sessions.sql
- **Trạng thái:** active

### BR-CLB-002 · Sức chứa buổi chơi và hàng chờ · constraint

- **Nội dung:** Số chỗ từ 2 đến 40. Số người `joined` không bao giờ vượt số chỗ, kể cả khi nhiều người tham gia đồng thời. Khi đầy người mới vào hàng chờ; khi có chỗ trống, người chờ lâu nhất được thăng lên trước. Không giảm số chỗ xuống dưới số người đã vào; tăng số chỗ thì thăng hàng chờ.
- **Áp dụng khi:** Tham gia, rời, sửa buổi chơi.
- **Vì sao:** Công bằng và không quá tải.
- **Xuất xứ:** S3:migrations/20261128001000_clubs_sessions.sql, S5 flow 5d
- **Trạng thái:** active

### BR-CLB-003 · Công thức chia chi phí · computation

- **Nội dung:** Phần mỗi người = tổng chi phí chia đều cho số người, làm tròn lên đến 1.000 VND tiếp theo, để chủ buổi không bị hụt. Số người tối thiểu là 1. Hiển thị phần của mỗi người và phần khi đủ chỗ. Tổng chi phí từ 0 đến 100.000.000 VND.
- **Áp dụng khi:** Hiển thị buổi chơi.
- **Vì sao:** Minh bạch, ổn định, dễ chia tiền mặt.
- **Xuất xứ:** S3:migrations/20261128001000_clubs_sessions.sql, S5 flow 5c
- **Trạng thái:** active

### BR-CLB-004 · Giờ chốt hủy chỗ · constraint

- **Nội dung:** Mặc định 120 phút trước giờ chơi (0 đến 10.080 phút, chủ buổi đặt). Người đã `joined` không tự rời trong khoảng chốt. Người trong hàng chờ rời được bất cứ lúc nào.
- **Áp dụng khi:** Rời buổi chơi.
- **Vì sao:** Hạn chế bỏ chỗ sát giờ.
- **Xuất xứ:** S3:migrations/20261128001000_clubs_sessions.sql
- **Trạng thái:** active

### BR-CLB-005 · Phạm vi nhìn thấy buổi chơi · constraint

- **Nội dung:** Buổi chơi có chế độ `public` hoặc `club`. Buổi `club` chỉ thành viên CLB thấy và tham gia; buổi `club` bắt buộc có CLB. Khi rời hoặc bị xóa khỏi CLB, người dùng bị bỏ khỏi các buổi `club` sắp diễn ra.
- **Áp dụng khi:** Xem, tham gia buổi chơi.
- **Vì sao:** Giữ riêng tư nhóm.
- **Xuất xứ:** S3:migrations/20261128001000_clubs_sessions.sql
- **Trạng thái:** active

### BR-CLB-006 · Nhắc lịch · action-enabler

- **Nội dung:** Mỗi người tham gia nhận nhắc lịch 24 giờ và 2 giờ trước giờ chơi, mỗi loại tối đa một lần. Tác vụ chạy mỗi 10 phút.
- **Áp dụng khi:** Buổi chơi sắp diễn ra.
- **Vì sao:** Giảm vắng mặt.
- **Xuất xứ:** S3:migrations/20261128001000_clubs_sessions.sql
- **Trạng thái:** active

### BR-CLB-007 · Hợp lệ của ván và trận · constraint

- **Nội dung:** Một ván hợp lệ khi bên thắng đạt 21 điểm và hơn 2 điểm, hoặc 30-29. Mỗi trận có 1 đến 3 ván. Chỉ người đã tham gia buổi đã bắt đầu, và là một người chơi trong trận, mới ghi được kết quả. Kết quả ở trạng thái `pending` cho đến khi đối thủ xác nhận.
- **Áp dụng khi:** Ghi kết quả.
- **Vì sao:** Dữ liệu kết quả đáng tin để tính rating.
- **Xuất xứ:** S3:migrations/20261128001000_clubs_sessions.sql, S4:tournaments.md#Scores
- **Trạng thái:** active

### BR-CLB-008 · Xác nhận kết quả · action-enabler

- **Nội dung:** Chỉ đối thủ của người ghi được xác nhận hoặc phản đối. Người ghi xóa được kết quả chưa xác nhận (sửa lỗi = xóa rồi ghi lại). Chỉ kết quả `confirmed` được đưa vào đầu vào tính rating; `pending` và `disputed` không bao giờ vào.
- **Áp dụng khi:** Xác nhận kết quả.
- **Vì sao:** Chống gian lận và nhập nhầm.
- **Xuất xứ:** S3:migrations/20261128001000_clubs_sessions.sql, S3:migrations/20261128001300_ratings.sql
- **Trạng thái:** active

### BR-CHT-001 · Giới hạn tin nhắn · constraint

- **Nội dung:** Tin tối đa 2.000 ký tự; ảnh tối đa 5 MB, JPEG, PNG, WebP, kích thước client thu nhỏ còn tối đa 1.600 px. Tối đa 30 tin mỗi phút. Gửi lại cùng mã client không tạo tin trùng. Chỉ gửi được khi hai bên không chặn nhau và không ai bị cấm.
- **Áp dụng khi:** Gửi tin.
- **Vì sao:** Chống spam, đảm bảo idempotent.
- **Xuất xứ:** S4:chat.md
- **Trạng thái:** active

### BR-CHT-002 · Lưu trữ tin nhắn · constraint

- **Nội dung:** Tin được giữ 365 ngày; hội thoại đang có báo cáo mở không bị xóa. Kiểm duyệt viên chỉ đọc được hội thoại khi có báo cáo mở. Xóa tài khoản xóa hội thoại và ảnh của người đó.
- **Áp dụng khi:** Nhiệm vụ dọn dẹp hằng đêm.
- **Vì sao:** Cân bằng riêng tư và khả năng kiểm duyệt.
- **Xuất xứ:** S4:chat.md#Retention
- **Trạng thái:** active

### BR-CRT-001 · Một đánh giá mỗi người mỗi sân · constraint

- **Nội dung:** Đánh giá từ 1 đến 5 sao, nhận xét tối đa 2.000 ký tự, tối đa 3 ảnh. Mỗi người chỉ có một đánh giá cho một sân (sửa thay vì thêm). Chỉ đánh giá sân đã xuất bản. Điểm trung bình và số đánh giá của sân luôn khớp các đánh giá đang hiển thị.
- **Áp dụng khi:** Viết, sửa, xóa đánh giá.
- **Vì sao:** Đánh giá công bằng, khó spam.
- **Xuất xứ:** S4:court-map.md#Data
- **Trạng thái:** active

### BR-CRT-002 · Đề xuất sân và xuất bản · action-enabler

- **Nội dung:** Đề xuất sân chỉ người gửi và admin đọc được. Admin duyệt thì tạo sân ở trạng thái nháp; admin phải xuất bản sân sau đó mới hiện công khai.
- **Áp dụng khi:** Duyệt đề xuất.
- **Vì sao:** Kiểm soát chất lượng dữ liệu sân.
- **Xuất xứ:** S4:court-map.md#Data
- **Trạng thái:** active

### BR-CRT-003 · Bộ lọc sân · computation

- **Nội dung:** Lọc giá "tối đa X VND/giờ" so sánh với mức giá thấp nhất của sân. "Đang mở cửa" tính theo giờ Việt Nam. Nút Zalo mở `zalo.me/<số>`, dùng số Zalo của sân, nếu không có thì dùng số điện thoại.
- **Áp dụng khi:** Lọc, liên hệ sân.
- **Vì sao:** Kết quả dùng được ngay.
- **Xuất xứ:** S4:court-map.md#Where-things-are
- **Trạng thái:** active

### BR-TRN-001 · Cấu hình giải đấu · constraint

- **Nội dung:** Số đăng ký từ 4 đến 64. Thể thức `singles`, `doubles`, `mixed`; kiểu bảng `groups_knockout` hoặc `single_elimination`; khoảng trình độ 1 đến 7; số người đi tiếp mỗi bảng mặc định 2. Vòng đời: `draft`, `registration_open`, `in_progress`, `finished`. Không sinh lại bảng sau khi bắt đầu; không có trận hạng ba. Giải đôi nam nữ không kiểm tra giới tính (hồ sơ chưa có trường giới tính, xem Q-004).
- **Áp dụng khi:** Tạo và chạy giải.
- **Vì sao:** Giữ giải đơn giản và nhất quán.
- **Xuất xứ:** S4:tournaments.md
- **Trạng thái:** active

### BR-TRN-002 · Xếp hạt giống và chia bảng · computation

- **Nội dung:** Thứ tự xếp hạt giống: rating (nếu có), rồi trình độ (trung bình của cặp), rồi thời điểm đăng ký. Loại trực tiếp dùng thứ tự chuẩn (1 gặp n, 2 gặp n-1); hạt giống vượt số người được miễn vòng 1. Vòng bảng: số bảng = làm tròn lên (n/4), tối thiểu 2, rải hạt giống kiểu rắn, vòng tròn mỗi bảng. Xếp hạng trong bảng: số trận thắng, hiệu số ván, hiệu số điểm, rồi hạt giống.
- **Áp dụng khi:** Sinh bảng đấu.
- **Vì sao:** Bảng cân bằng và có thể tái tạo.
- **Xuất xứ:** S4:tournaments.md#Bracket-generation
- **Trạng thái:** active

### BR-TRN-003 · Nhập và xác nhận điểm trận giải · action-enabler

- **Nội dung:** Thắng 2 trong 3 ván, mỗi ván theo BR-CLB-007. Một người của một đội nhập điểm; đội kia xác nhận hoặc phản đối. Người nhập sửa được cho đến khi đối thủ phản hồi. Phản đối chuyển người tổ chức; người tổ chức đặt điểm cuối. Xác nhận thì ghi người thắng, đưa vào kết quả trận (và đầu vào rating), đẩy người thắng sang trận kế; khi trận cuối bảng được xác nhận thì điền người đi tiếp; sau chung kết thì đặt nhà vô địch và kết thúc giải.
- **Áp dụng khi:** Nhập điểm giải.
- **Vì sao:** Kết quả đáng tin và tự động hóa đường đi.
- **Xuất xứ:** S4:tournaments.md#Scores
- **Trạng thái:** active

### BR-TRN-004 · Phương pháp rating Glicko-2 · computation

- **Nội dung:** Rating khởi tạo 1.500, RD 350, volatility 0,06, tau 0,5. Mỗi trận đã xác nhận là một kỳ tính, phát lại theo thứ tự (thời điểm xác nhận, mã trận) nên kết quả xác định và lặp lại được. Đơn và đôi tính riêng; đôi: mỗi người cập nhật theo rating và RD trung bình của đội đối thủ. Chỉ tính trận 1 đối 1 hoặc 2 đối 2 có người thắng rõ ràng.
- **Áp dụng khi:** Mỗi lần có trận xác nhận.
- **Vì sao:** Phương pháp Glickman 2013, chống dao động thất thường khi ít trận.
- **Xuất xứ:** S3:migrations/20261128001300_ratings.sql, S3:packages/core/src/glicko2.ts
- **Trạng thái:** active

### BR-TRN-005 · Điều kiện lên bảng xếp hạng · computation

- **Nội dung:** Cần ít nhất 5 trận đã xác nhận ở thể thức đó mới được xếp hạng; dưới 5 trận hiển thị nhãn tạm thời (provisional). Bảng xếp hạng theo thành phố, nhóm trình độ (người mới 1-2, trung bình 3-4, nâng cao 5-7), đơn hoặc đôi; 20 dòng mỗi trang. Người bị ẩn hoặc có quan hệ chặn không hiện.
- **Áp dụng khi:** Xem xếp hạng.
- **Vì sao:** Hạng chỉ có nghĩa khi đủ dữ liệu.
- **Xuất xứ:** S3:packages/core/src/ratings.ts, S3:migrations/20261128001300_ratings.sql
- **Trạng thái:** active

### BR-BKG-001 · Không đặt trùng · constraint

- **Nội dung:** Một slot của một sân không có hai đặt chỗ đang hiệu lực chồng thời gian. Ràng buộc nằm ở tầng dữ liệu.
- **Áp dụng khi:** Đặt sân.
- **Vì sao:** Chủ sân và người đặt tin vào lịch.
- **Xuất xứ:** S2#§4 R3-BOOK
- **Trạng thái:** planned (R3)

### BR-BKG-002 · Vòng đời đặt chỗ · constraint

- **Nội dung:** Đặt chỗ đi theo giữ chỗ, xác nhận, hủy. Giữ chỗ 10 phút; hủy miễn phí đến 24 giờ trước giờ chơi; hủy muộn mất cọc (Q-001, A-004, Ban chấp nhận 2026-11-29).
- **Áp dụng khi:** Đặt, hủy sân.
- **Vì sao:** Tránh giữ chỗ vô hạn.
- **Xuất xứ:** S2#§4 R3-BOOK.
- **Trạng thái:** planned (R3)

### BR-BKG-003 · Thanh toán mock và tiền về sân · constraint

- **Nội dung:** Thanh toán online chỉ qua nhà cung cấp mock có trang checkout sandbox (chọn thành công, thất bại, hủy). Webhook xử lý idempotent. Mô hình dài hạn: tiền về tài khoản sân, nền tảng không thu hộ. Cọc 30% hoặc trả toàn bộ, người chơi chọn; hoàn theo mốc thời gian hủy (Q-002, A-004, Ban chấp nhận 2026-11-29).
- **Áp dụng khi:** Thanh toán, hoàn tiền.
- **Vì sao:** Không dùng tiền thật; tránh bị coi là trung gian thanh toán.
- **Xuất xứ:** S2#§2, S1#§9 rủi ro 7.
- **Trạng thái:** planned (R3)

## Inline chờ relink

| `BR-xxx`   | Vị trí inline | Trạng thái |
| ---------- | ------------- | ---------- |
| (không có) |               |            |

## Lịch sử

- 2026-11-28: tạo file (ITA-65), 38 quy tắc harvest từ migration, docs và strategy.
