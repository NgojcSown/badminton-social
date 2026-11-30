// Generates the Liquid Glass HTML mockups (html/) and, with --png, screenshots (png/).
// Run from repo root: node docs/req/05-design/liquid-glass/mockups/src/build.mjs --png
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
mkdirSync(join(root, "html"), { recursive: true });
mkdirSync(join(root, "png"), { recursive: true });

const P = {
  home: "M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
  users:
    "M9 11a3.2 3.2 0 1 0 0-6.4A3.2 3.2 0 0 0 9 11zM3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5M16 5.2a3 3 0 0 1 0 5.6M18 14.8c1.8.7 3 2.4 3 5.2",
  pin: "M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
  msg: "M5 4h14a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H9l-5 4V5a1 1 0 0 1 1-1z",
  news: "M5 4h11a1 1 0 0 1 1 1v14H6a2 2 0 0 1-2-2V5a1 1 0 0 1 1-1zM17 9h3v8a2 2 0 0 1-2 2M7.5 8h6M7.5 12h6M7.5 16h4",
  shield: "M12 3l7 3v6c0 4.4-3 7.7-7 9-4-1.3-7-4.6-7-9V6z",
  grid: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  bell: "M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7zM10 20a2 2 0 0 0 4 0",
  search: "M11 17a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM20 20l-4.2-4.2",
  heart: "M12 20s-8-4.9-8-10.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.5C20 15.1 12 20 12 20z",
  back: "M15 5l-7 7 7 7",
  plus: "M12 5v14M5 12h14",
  star: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z",
  cal: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  trophy: "M8 4h8v5a4 4 0 0 1-8 0zM8 6H4v1a4 4 0 0 0 4 4M16 6h4v1a4 4 0 0 1-4 4M12 13v4M8 20h8",
  dots: "M5 12h.01M12 12h.01M19 12h.01",
  check: "M5 12l5 5 9-10",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2",
  filter: "M4 6h16M7 12h10M10 18h4",
  send: "M4 12l16-8-6 16-3-7z",
  image: "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4",
  globe: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18",
  up: "M6 15l6-6 6 6",
  down: "M6 9l6 6 6-6",
  qr: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h3v3h-3zM19 19h1M14 20h3",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z",
  cash: "M3 7h18v10H3zM12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  share: "M12 4v12M8 8l4-4 4 4M5 14v6h14v-6",
};
const I = (n, c = "", fill = false) =>
  `<svg class="i ${c} ${fill ? "fill" : ""}" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;

const grad = (a, b, c) => `background:linear-gradient(135deg,${a},${b}${c ? "," + c : ""})`;
const av = (txt, a = "#0f766e", b = "#0891b2", s = 44) =>
  `<div class="avatar" style="width:${s}px;height:${s}px;${grad(a, b)}">${txt}</div>`;
// Court photo stand-in drawn with CSS (no external assets).
const court = (h, r = 16) =>
  `<div class="art" style="height:${h}px;border-radius:${r}px;${grad("#0e7490", "#115e59", "#164e63")}"><div style="position:absolute;inset:14% 8%;border:2px solid rgba(255,255,255,.7);border-radius:6px"></div><div style="position:absolute;left:50%;top:14%;bottom:14%;width:2px;background:rgba(255,255,255,.7)"></div><div style="position:absolute;left:8%;right:8%;top:50%;height:2px;background:rgba(255,255,255,.5)"></div><div style="position:absolute;right:-30px;top:-30px;width:120px;height:120px;border-radius:50%;background:radial-gradient(circle,rgba(253,224,71,.55),transparent 70%)"></div></div>`;

const T = {
  vi: {
    lang: "vi",
    tabs: ["Bảng tin", "Bạn chơi", "Câu lạc bộ", "Sân cầu", "Tin nhắn"],
    feed: "Bảng tin",
    all: "Tất cả",
    following: "Đang theo dõi",
    clubs: "CLB",
    compose: "Bạn đang nghĩ gì?",
    post: "Đăng",
    like: "Thích",
    comment: "Bình luận",
    more: "Thêm tùy chọn",
    p1: "Tối nay còn thiếu 2 người đánh đôi ở sân Tây Hồ, trình độ trung bình. Ai tham gia không?",
    p1t: "2 giờ trước",
    p1l: "24 lượt thích · 6 bình luận",
    p2: "Vừa thắng trận giao hữu 21-17, 19-21, 21-18. Cảm ơn cả nhóm!",
    p2t: "5 giờ trước",
    p2l: "58 lượt thích · 11 bình luận",
    nav: ["Bảng tin", "Tìm bạn", "Sân", "CLB", "Giải đấu", "Tin nhắn"],
    navSkip: "Bỏ qua điều hướng",
    account: "Tài khoản",
    signout: "Đăng xuất",
    profile: "Hồ sơ của tôi",
    settings: "Cài đặt",
    reduceT: "Giảm trong suốt",
    side: "Buổi chơi sắp tới",
    s1: "Thứ Bảy 19:00 · Tây Hồ",
    s1m: "Còn 2 chỗ",
    s2: "Chủ nhật 08:00 · Cầu Giấy",
    s2m: "Đã đủ người",
    courts: "Sân",
    search: "Tìm sân, quận, khu vực",
    filters: ["Hà Nội", "Giá", "Đang mở", "Trong nhà"],
    cname: "Sân Cầu Lông Tây Hồ (mẫu)",
    caddr: "12 Xuân Diệu, Tây Hồ, Hà Nội",
    price: "70.000 ₫/giờ",
    open: "Đang mở",
    rating: "4,6 trên 5 sao",
    reviews: "128 đánh giá",
    view: "Xem chi tiết",
    sample: "Dữ liệu mẫu",
    list: "Danh sách",
    map: "Bản đồ",
    nearby: "12 sân gần bạn",
    info: "Thông tin",
    hours: "Giờ mở cửa hôm nay: 06:00 – 22:00",
    allHours: "Xem cả tuần",
    surface: "Mặt sân thảm PVC · 6 sân · có chỗ đỗ xe",
    rev: "Đánh giá",
    r1: "Sân sạch, đèn sáng, chủ sân thân thiện.",
    r1n: "Minh Anh",
    book: "Đặt sân",
    from: "Từ 70.000 ₫",
    write: "Viết đánh giá",
    booking: "Đặt sân",
    pick: "Chọn ngày",
    slots: "Chọn khung giờ",
    avail: "Còn trống",
    held: "Đang giữ chỗ",
    full: "Hết chỗ",
    payment: "Cách thanh toán",
    payAt: "Trả tại sân",
    payAtD: "Xác nhận ngay, trả khi đến chơi",
    vietqr: "Chuyển khoản VietQR (mô phỏng)",
    vietqrD: "Mã QR mô phỏng, không có giao dịch thật",
    sum: "Tóm tắt",
    sumL: "Thứ Bảy 05/12 · 19:00–20:00 · Sân 3",
    total: "Tổng",
    confirm: "Xác nhận đặt sân",
    hold: "Giữ chỗ 10:00 phút",
    free: "Hủy miễn phí đến 24 giờ trước giờ chơi",
    dayN: ["T2", "T3", "T4", "T5", "T6", "T7", "CN"],
    profile: "Hồ sơ",
    pname: "Trần Quang Huy",
    plevel: "Trung bình · Hà Nội",
    follow: "Theo dõi",
    message: "Nhắn tin",
    ratingT: "Điểm xếp hạng",
    ratingSum: "Tăng 62 điểm trong 10 trận gần nhất",
    recent: "10 trận gần nhất",
    win: "Thắng",
    loss: "Thua",
    dbl: "Đôi",
    sgl: "Đơn",
    vs: "gặp",
    blockQ: "Chặn người dùng",
    report: "Báo cáo",
    followers: "người theo dõi",
    matches: "trận",
    tourneys: "Giải đấu",
    tabsT: ["Sắp tới", "Của tôi", "Đã kết thúc"],
    tn1: "Giải mở rộng Hà Nội – mùa đông",
    tn1d: "13–14/12 · Đôi nam nữ · Trung bình",
    tn1s: "Mở đăng ký",
    tn1m: "24/32 đội · Lệ phí 200.000 ₫",
    tn2: "Giải CLB Tây Hồ",
    tn2d: "20/12 · Đơn nam · Khá",
    tn2s: "Đã đủ đội",
    tn2m: "16/16 người · Lệ phí 100.000 ₫",
    tn3: "Giao hữu cuối năm",
    tn3d: "27/12 · Đôi nữ · Mới chơi",
    tn3s: "Sắp mở",
    tn3m: "Mở đăng ký ngày 01/12",
    reg: "Đăng ký",
    rank: "Xem bảng xếp hạng",
    messages: "Tin nhắn",
    m1: "Lan Phương",
    m1t: "Mai 19:00 ở Tây Hồ nhé?",
    m1h: "10:42",
    m2: "CLB Tây Hồ",
    m2t: "Hưng: Mình đặt thêm sân 4 rồi",
    m2h: "Hôm qua",
    m3: "Đức Anh",
    m3t: "Cảm ơn bạn, hẹn lần sau!",
    m3h: "Thứ Hai",
    writeMsg: "Nhắn tin cho Lan Phương",
    t1: "Chào Huy, tối nay bạn đánh đôi được không?",
    t2: "Được, mấy giờ ở sân nào vậy?",
    t3: "Mai 19:00 ở Tây Hồ nhé?",
    t4: "Chốt, mình đặt sân giờ đây.",
    unread: "chưa đọc",
    blocked: "Ẩn cuộc trò chuyện",
    notifs: "Thông báo",
    markAll: "Đánh dấu đã đọc",
    today: "Hôm nay",
    earlier: "Trước đó",
    newL: "Mới",
    n1: "Lan Phương đã mời bạn chơi đôi",
    n1s: "Thứ Bảy 19:00 · Tây Hồ",
    n1t: "5 phút",
    n2: "Minh Anh và 3 người khác đã thích bài viết của bạn",
    n2s: "“Vừa thắng trận giao hữu…”",
    n2t: "1 giờ",
    n3: "Buổi chơi Chủ nhật bắt đầu lúc 08:00",
    n3s: "Nhắc nhở · Sân Cầu Giấy",
    n3t: "Hôm qua",
    n4: "Hưng đã bình luận bài viết của bạn",
    n4s: "“Hẹn tuần sau nhé!”",
    n4t: "Hôm qua",
    shellNote: "Nội dung cuộn dưới thanh kính",
    scrolled: "Đã cuộn",
    rtNote: "Giảm trong suốt: nền đặc",
    axNote: "Cỡ chữ lớn nhất",
  },
  en: {
    lang: "en",
    tabs: ["Feed", "Find", "Clubs", "Courts", "Messages"],
    feed: "Feed",
    all: "All",
    following: "Following",
    clubs: "Clubs",
    compose: "What's on your mind?",
    post: "Post",
    like: "Like",
    comment: "Comment",
    more: "More options",
    p1: "Two more doubles players needed tonight at Tay Ho, intermediate level. Anyone in?",
    p1t: "2h ago",
    p1l: "24 likes · 6 comments",
    p2: "Just won a friendly 21-17, 19-21, 21-18. Thanks, everyone!",
    p2t: "5h ago",
    p2l: "58 likes · 11 comments",
    nav: ["Feed", "Find players", "Courts", "Clubs", "Tournaments", "Messages"],
    navSkip: "Skip navigation",
    account: "Account",
    signout: "Sign out",
    profile: "My profile",
    settings: "Settings",
    reduceT: "Reduce transparency",
    side: "Upcoming sessions",
    s1: "Sat 7:00 PM · Tay Ho",
    s1m: "2 spots left",
    s2: "Sun 8:00 AM · Cau Giay",
    s2m: "Full",
    courts: "Courts",
    search: "Search courts, district, area",
    filters: ["Hanoi", "Price", "Open now", "Indoor"],
    cname: "Tay Ho Badminton Court (sample)",
    caddr: "12 Xuan Dieu, Tay Ho, Hanoi",
    price: "70,000 ₫/hour",
    open: "Open now",
    rating: "4.6 out of 5 stars",
    reviews: "128 reviews",
    view: "View details",
    sample: "Sample data",
    list: "List",
    map: "Map",
    nearby: "12 courts near you",
    info: "Info",
    hours: "Today's hours: 6:00 AM – 10:00 PM",
    allHours: "See full week",
    surface: "PVC mat · 6 courts · parking available",
    rev: "Reviews",
    r1: "Clean courts, bright lights, friendly owner.",
    r1n: "Minh Anh",
    book: "Book court",
    from: "From 70,000 ₫",
    write: "Write a review",
    booking: "Book a court",
    pick: "Choose a date",
    slots: "Choose a time slot",
    avail: "Available",
    held: "On hold",
    full: "Full",
    payment: "Payment",
    payAt: "Pay at the court",
    payAtD: "Confirmed now, pay when you play",
    vietqr: "VietQR transfer (mock)",
    vietqrD: "Mock QR code, no real transaction",
    sum: "Summary",
    sumL: "Sat 05/12 · 7:00–8:00 PM · Court 3",
    total: "Total",
    confirm: "Confirm booking",
    hold: "Held for 10:00 min",
    free: "Free cancellation up to 24 hours before play",
    dayN: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    profile: "Profile",
    pname: "Tran Quang Huy",
    plevel: "Intermediate · Hanoi",
    follow: "Follow",
    message: "Message",
    ratingT: "Rating",
    ratingSum: "Up 62 points over the last 10 matches",
    recent: "Last 10 matches",
    win: "Win",
    loss: "Loss",
    dbl: "Doubles",
    sgl: "Singles",
    vs: "vs",
    blockQ: "Block user",
    report: "Report",
    followers: "followers",
    matches: "matches",
    tourneys: "Tournaments",
    tabsT: ["Upcoming", "Mine", "Finished"],
    tn1: "Hanoi Open – Winter",
    tn1d: "Dec 13–14 · Mixed doubles · Intermediate",
    tn1s: "Registration open",
    tn1m: "24/32 teams · Fee 200,000 ₫",
    tn2: "Tay Ho Club Cup",
    tn2d: "Dec 20 · Men's singles · Advanced",
    tn2s: "Full",
    tn2m: "16/16 players · Fee 100,000 ₫",
    tn3: "Year-end friendly",
    tn3d: "Dec 27 · Women's doubles · Beginner",
    tn3s: "Opening soon",
    tn3m: "Registration opens Dec 1",
    reg: "Register",
    rank: "View rankings",
    messages: "Messages",
    m1: "Lan Phuong",
    m1t: "Tomorrow 7 PM at Tay Ho?",
    m1h: "10:42",
    m2: "Tay Ho Club",
    m2t: "Hung: I booked court 4 as well",
    m2h: "Yesterday",
    m3: "Duc Anh",
    m3t: "Thanks, see you next time!",
    m3h: "Mon",
    writeMsg: "Message Lan Phuong",
    t1: "Hi Huy, can you play doubles tonight?",
    t2: "Sure, what time and which court?",
    t3: "Tomorrow 7 PM at Tay Ho?",
    t4: "Deal, booking the court now.",
    unread: "unread",
    blocked: "Hide conversation",
    notifs: "Notifications",
    markAll: "Mark all as read",
    today: "Today",
    earlier: "Earlier",
    newL: "New",
    n1: "Lan Phuong invited you to play doubles",
    n1s: "Sat 7:00 PM · Tay Ho",
    n1t: "5 min",
    n2: "Minh Anh and 3 others liked your post",
    n2s: "“Just won a friendly…”",
    n2t: "1h",
    n3: "Sunday's session starts at 8:00 AM",
    n3s: "Reminder · Cau Giay court",
    n3t: "Yesterday",
    n4: "Hung commented on your post",
    n4s: "“See you next week!”",
    n4t: "Yesterday",
    shellNote: "Content scrolls under the glass bars",
    scrolled: "Scrolled",
    rtNote: "Reduce transparency: solid surfaces",
    axNote: "Largest text size",
  },
};

/* ---------- shared chrome ---------- */
const statusBar = () =>
  `<div class="status-bar"><span>9:41</span><span class="row" style="gap:6px">${I("globe", "sm")}</span></div>`;
const mHead = (title, { back = false, bell = true, trailing = "" } = {}) => `
<header class="m-head glass">
  ${back ? `<div class="btn round glassb" aria-label="Back">${I("back")}</div>` : ""}
  <div class="h2 grow" style="font-size:1.375rem">${title}</div>${trailing}
  ${bell ? `<div class="btn round ghost" style="position:relative" aria-label="Notifications">${I("bell")}<span class="badge" style="position:absolute;top:2px;right:2px">3</span></div>` : ""}
</header>`;
const TABI = ["news", "users", "shield", "pin", "msg"];
const mTabs = (t, on, extra = {}) => `
<nav class="m-tabs glass" aria-label="Primary">
  ${t.tabs.map((l, i) => `<div class="m-tab ${i === on ? "on" : ""}">${I(TABI[i])}<span>${l}</span>${i === 4 ? `<span class="badge">2</span>` : ""}</div>`).join("")}
</nav><div class="home-ind"></div>`;
const wBar = (t, on, { menu = false } = {}) => `
<header class="w-bar glass">
  <div class="brand"><div class="logo">${I("trophy", "sm")}</div>Badminton</div>
  ${t.nav.map((l, i) => `<span class="w-link ${i === on ? "on" : ""}">${l}${i === 5 ? `<span class="badge">2</span>` : ""}</span>`).join("")}
  <span class="grow"></span>
  <span class="w-link" style="position:relative" aria-label="${t.notifs}">${I("bell")}<span class="badge" style="position:absolute;top:6px;right:6px">3</span></span>
  <span class="w-link">${I("globe", "sm")} ${t.lang.toUpperCase()}</span>
  ${av("QH", "#0f766e", "#0891b2", 40)}
  ${
    menu
      ? `<div class="glass strong" style="position:absolute;top:72px;right:12px;width:240px;border-radius:20px;padding:8px;font-size:.9375rem">
    <div class="row" style="padding:10px 12px"><div class="grow"><div class="b">Trần Quang Huy</div><div class="muted sm">huy@test.local</div></div></div><div class="hr"></div>
    ${[t.profile, t.settings].map((x) => `<div class="row" style="min-height:44px;padding:0 12px">${x}</div>`).join("")}
    <div class="row" style="min-height:44px;padding:0 12px;justify-content:space-between">${t.reduceT}<span class="status ok" style="min-height:24px">${t.lang === "vi" ? "Tắt" : "Off"}</span></div><div class="hr"></div>
    <div class="row" style="min-height:44px;padding:0 12px">${t.signout}</div></div>`
      : ""
  }
</header>`;

/* ---------- screens: mobile ---------- */
const postCard = (t, txt, time, likes, img) => `
<article class="card" style="padding:16px">
  <div class="row">${av("LP", "#7c3aed", "#db2777")}<div class="grow"><div class="b">Lan Phương</div><div class="muted sm">${time}</div></div><div class="btn round ghost" aria-label="${t.more}">${I("dots")}</div></div>
  <p style="margin:12px 0">${txt}</p>${img ? court(150) : ""}
  <div class="muted sm" style="margin:10px 0 6px">${likes}</div><div class="hr"></div>
  <div class="row" style="margin-top:6px"><span class="btn ghost" style="flex:1">${I("heart", "sm")}${t.like}</span><span class="btn ghost" style="flex:1">${I("msg", "sm")}${t.comment}</span></div>
</article>`;
const mFeed = (t) => `
<div class="scroll"><div style="padding:116px 16px 120px" class="col">
  <div class="row" style="gap:8px;margin-bottom:12px"><span class="chip on">${t.all}</span><span class="chip">${t.following}</span><span class="chip">${t.clubs}</span></div>
  <div class="card row" style="margin-bottom:12px">${av("QH")}<div class="input grow">${t.compose}</div></div>
  <div class="col" style="gap:12px">${postCard(t, t.p1, t.p1t, t.p1l, true)}${postCard(t, t.p2, t.p2t, t.p2l, false)}</div>
</div></div>${mHead(t.feed)}<div class="fab" aria-label="${t.post}">${I("plus")}</div>${mTabs(t, 0)}`;

const mapArt = (w, h, markers = true, tt) => `
<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="position:absolute;inset:0" aria-hidden="true">
  <rect width="${w}" height="${h}" fill="#e8efe6"/><path d="M0 ${h * 0.62}C${w * 0.3} ${h * 0.5} ${w * 0.5} ${h * 0.78} ${w} ${h * 0.6}V${h}H0z" fill="#bfe0ec"/>
  <ellipse cx="${w * 0.75}" cy="${h * 0.3}" rx="${w * 0.15}" ry="${h * 0.08}" fill="#cfe8c7"/><ellipse cx="${w * 0.2}" cy="${h * 0.25}" rx="${w * 0.12}" ry="${h * 0.06}" fill="#cfe8c7"/>
  <g stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round"><path d="M0 ${h * 0.4}L${w} ${h * 0.3}"/><path d="M${w * 0.3} 0L${w * 0.45} ${h}"/><path d="M${w * 0.8} 0L${w * 0.6} ${h}"/></g>
  <g stroke="#f5d78a" stroke-width="3" fill="none"><path d="M0 ${h * 0.2}L${w} ${h * 0.52}"/></g>
</svg>`;
const cluster = (x, y, n, big) =>
  `<div class="glass clear" style="position:absolute;left:${x}px;top:${y}px;width:${big ? 52 : 44}px;height:${big ? 52 : 44}px;border-radius:50%;display:grid;place-items:center;font-weight:700;color:rgb(var(--fg));background:rgb(var(--primary)/.9);color:rgb(var(--primary-fg))">${n}</div>`;
const pinM = (x, y, on) =>
  `<div style="position:absolute;left:${x}px;top:${y}px;width:${on ? 40 : 32}px;height:${on ? 40 : 32}px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:${on ? "#0f766e" : "#fff"};border:3px solid #0f766e;box-shadow:var(--e2)"></div>`;
const courtRow = (t, n, a) =>
  `<div class="row" style="padding:12px 0">${court(64, 14)
    .replace('class="art"', 'class="art" ')
    .replace(
      /height:64px/,
      "width:72px;height:64px;flex:none",
    )}<div class="grow"><div class="b">${n}</div><div class="muted sm">${a}</div><div class="sm">${I("star", "sm fill")} ${t.rating}</div></div></div>`;
const mCourts = (t) => `
<div class="scroll">${mapArt(390, 844)}${cluster(70, 250, 8, true)}${cluster(250, 200, 5)}${cluster(300, 360, 3)}${pinM(150, 420, true)}${pinM(80, 520)}${pinM(260, 520)}</div>
<div class="m-head glass" style="flex-direction:column;align-items:stretch;gap:10px;padding-bottom:12px">
  <div class="row"><div class="input grow" style="border-radius:22px">${I("search")}${t.search}</div><div class="btn round ghost" style="position:relative">${I("bell")}<span class="badge" style="position:absolute;top:2px;right:2px">3</span></div></div>
  <div class="row" style="gap:8px;overflow:hidden">${t.filters.map((f, i) => `<span class="chip ${i === 0 ? "on" : ""}">${f}</span>`).join("")}</div>
</div>
<div class="sheet glass strong" style="bottom:100px;border-radius:28px;left:14px;right:14px;padding:14px 14px 14px">
  <div class="row">${court(84, 16).replace(/height:84px/, "width:92px;height:84px;flex:none")}<div class="grow"><div class="b">${t.cname}</div><div class="muted sm">${t.caddr}</div><div class="sm">${I("star", "sm fill")} ${t.rating} · ${t.price}</div><div class="row" style="margin-top:6px"><span class="status ok">${I("check", "sm")}${t.open}</span><span class="muted xs">${t.sample}</span></div></div></div>
  <div class="row" style="margin-top:12px"><span class="btn glassb grow">${t.view}</span><span class="btn primary grow">${t.book}</span></div>
</div>${mTabs(t, 3)}`;

const mCourt = (t) => `
<div class="scroll"><div style="position:absolute;top:0;left:0;right:0;height:300px;${grad("#0e7490", "#115e59", "#164e63")}"><div style="position:absolute;inset:22% 10% 14%;border:2px solid rgba(255,255,255,.7)"></div><div style="position:absolute;left:50%;top:22%;bottom:14%;width:2px;background:rgba(255,255,255,.7)"></div></div>
<div style="position:absolute;top:56px;left:16px;right:16px;display:flex;justify-content:space-between;z-index:5"><div class="btn round glass strong" style="color:rgb(var(--fg))">${I("back")}</div><div class="row"><div class="btn round glass strong">${I("share")}</div><div class="btn round glass strong">${I("heart")}</div></div></div>
<div style="position:absolute;top:262px;left:0;right:0;bottom:0;border-radius:32px 32px 0 0;background:rgb(var(--canvas));padding:20px 16px 150px;box-shadow:var(--e3)" class="col">
  <div class="h2">${t.cname}</div><div class="muted" style="margin:2px 0 8px">${t.caddr}</div>
  <div class="row" style="gap:8px;flex-wrap:wrap"><span class="status ok">${I("check", "sm")}${t.open}</span><span class="b">${I("star", "sm fill")} ${t.rating}</span><span class="muted sm">${t.reviews}</span></div>
  <div class="card col" style="margin-top:14px;gap:10px"><div class="b">${t.info}</div><div class="row">${I("clock", "sm")}<span class="sm">${t.hours}</span></div><div class="row"><span class="btn ghost" style="min-height:36px;font-size:.9375rem">${t.allHours} ${I("down", "sm")}</span></div><div class="sm muted">${t.surface}</div></div>
  <div class="card col" style="margin-top:12px;gap:8px"><div class="row"><div class="b grow">${t.rev}</div><span class="btn ghost" style="min-height:36px;font-size:.9375rem">${t.write}</span></div><div class="row">${av("MA", "#d97706", "#db2777", 36)}<div><div class="b sm">${t.r1n}</div><div class="sm">${t.r1}</div></div></div></div>
</div></div>
<div class="glass strong" style="position:absolute;left:0;right:0;bottom:0;padding:12px 16px 34px;border-radius:28px 28px 0 0;z-index:20"><div class="row"><div class="grow"><div class="muted sm">${t.from.split(" ")[0]}</div><div class="b" style="font-size:1.125rem">${t.from.replace(/^\S+ /, "")}</div></div><span class="btn primary" style="min-width:150px">${t.book}</span></div></div><div class="home-ind"></div>`;

const slot = (t, label, st) => {
  const m = {
    a: ["", t.avail, "check"],
    h: ["opacity:.95", t.held, "clock"],
    f: ["", t.full, null],
    s: ["", t.lang === "vi" ? "Đã chọn" : "Selected", "check"],
  }[st];
  const base =
    st === "s"
      ? "background:rgb(var(--primary));color:rgb(var(--primary-fg));border-color:rgb(var(--primary))"
      : st === "f"
        ? "background:rgb(var(--secondary));color:rgb(var(--muted));border-color:transparent;text-decoration:line-through"
        : "background:rgb(var(--surface));border-color:rgb(var(--control))";
  return `<div style="min-height:56px;border-radius:16px;border:1px solid;${base};padding:8px 10px" class="col"><span class="b">${label}</span><span class="xs row" style="gap:4px;text-decoration:none">${m[2] ? I(m[2], "sm") : ""}${m[1]}</span></div>`;
};
const slotsGrid = (t, cols) =>
  `<div style="display:grid;grid-template-columns:repeat(${cols},1fr);gap:8px">${[
    ["17:00", "a"],
    ["18:00", "a"],
    ["19:00", "s"],
    ["20:00", "h"],
    ["21:00", "f"],
    ["22:00", "a"],
  ]
    .map(([l, s]) => slot(t, l, s))
    .join("")}</div>`;
const dayStrip = (t) =>
  `<div class="row" style="gap:8px">${t.dayN.map((d, i) => `<div style="flex:1;min-height:64px;border-radius:18px;display:flex;flex-direction:column;align-items:center;justify-content:center;${i === 5 ? "background:rgb(var(--primary));color:rgb(var(--primary-fg))" : "background:rgb(var(--surface));border:1px solid rgb(var(--card-edge))"}"><span class="xs">${d}</span><span class="b">${[30, 1, 2, 3, 4, 5, 6][i]}</span></div>`).join("")}</div>`;
const payOpt = (t, icon, a, b, on) =>
  `<div class="row card" style="padding:12px 14px;${on ? "border:2px solid rgb(var(--primary))" : ""}">${I(icon)}<div class="grow"><div class="b">${a}</div><div class="muted sm">${b}</div></div><div style="width:22px;height:22px;border-radius:50%;border:2px solid rgb(var(--primary));display:grid;place-items:center">${on ? `<div class="dot" style="width:12px;height:12px"></div>` : ""}</div></div>`;
const mBooking = (t) =>
  `
<div class="scroll"><div style="padding:116px 16px 170px" class="col">
  <div class="row" style="margin-bottom:8px"><div class="grow"><div class="b">${t.cname}</div><div class="muted sm">Sân 3 · ${t.price}</div></div></div>
  <div class="b" style="margin:6px 0">${t.pick}</div>${dayStrip(t)}
  <div class="b" style="margin:16px 0 6px">${t.slots}</div>${slotsGrid(t, 3)}
  <div class="b" style="margin:16px 0 6px">${t.payment}</div><div class="col" style="gap:8px">${payOpt(t, "cash", t.payAt, t.payAtD, true)}${payOpt(t, "qr", t.vietqr, t.vietqrD, false)}</div>
</div></div>${mHead(t.booking, { back: true, bell: false })}
<div class="glass strong" style="position:absolute;left:12px;right:12px;bottom:22px;border-radius:30px;padding:14px;z-index:20"><div class="muted sm">${t.sumL}</div><div class="row" style="margin-top:4px"><div class="grow"><span class="muted sm">${t.total}</span> <span class="b" style="font-size:1.25rem">70.000 ₫</span></div><span class="btn primary">${t.confirm}</span></div><div class="muted xs" style="margin-top:6px">${t.hold} · ${t.free}</div></div><div class="home-ind"></div>`.replace(
    /70\.000 ₫/,
    (m) => (t.lang === "en" ? "70,000 ₫" : m),
  );

const chart = (w, h) => {
  const pts = [20, 34, 28, 46, 40, 58, 52, 70, 66, 82];
  const d = pts
    .map((v, i) => `${i ? "L" : "M"}${(i * (w - 20)) / 9 + 10} ${h - 10 - (v / 100) * (h - 20)}`)
    .join("");
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" role="img" aria-label="chart"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgb(15 118 110)" stop-opacity=".28"/><stop offset="1" stop-color="rgb(15 118 110)" stop-opacity="0"/></linearGradient></defs><path d="${d}L${w - 10} ${h}L10 ${h}z" fill="url(#g)"/><path d="${d}" fill="none" stroke="rgb(15 118 110)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
};
const matchRow = (t, win, ty, sc, opp, d) =>
  `<div class="row" style="min-height:56px;padding:6px 0"><span class="status ${win ? "ok" : "bad"}" style="min-width:76px;justify-content:center">${I(win ? "check" : "plus", "sm").replace("<path", win ? "<path" : '<path transform="rotate(45 12 12)"')}${win ? t.win : t.loss}</span><div class="grow"><div class="b sm">${ty} · ${sc}</div><div class="muted xs">${t.vs} ${opp}</div></div><span class="b" style="color:rgb(var(--${win ? "success" : "danger"}))">${win ? "+18" : "−12"}</span></div>`;
const profileBody = (t, pad) => `
<div class="col" style="align-items:center;text-align:center;gap:6px">${av("QH", "#0f766e", "#0891b2", 88)}<div class="h2">${t.pname}</div><div class="muted">${t.plevel}</div><div class="muted sm">128 ${t.followers} · 214 ${t.matches}</div>
  <div class="row" style="margin-top:8px"><span class="btn primary">${I("plus", "sm")}${t.follow}</span><span class="btn glassb">${I("msg", "sm")}${t.message}</span><span class="btn round ghost" aria-label="${t.more}">${I("dots")}</span></div></div>
<div class="card col" style="margin-top:16px;gap:6px"><div class="row"><div class="b grow">${t.ratingT}</div><div class="h2" style="color:rgb(var(--primary))">1.482</div></div>${chart(pad, 90)}<div class="sm muted">${t.ratingSum}</div></div>
<div class="card col" style="margin-top:12px"><div class="b">${t.recent}</div>${matchRow(t, true, t.dbl, "21-17, 21-18", "Lan & Hùng", "")}<div class="hr"></div>${matchRow(t, false, t.sgl, "19-21, 18-21", "Đức Anh", "")}<div class="hr"></div>${matchRow(t, true, t.dbl, "21-15, 21-19", "Minh & Vy", "")}</div>`;
const mProfile = (t) =>
  `<div class="scroll"><div style="padding:116px 16px 120px">${profileBody(t, 340)}</div></div>${mHead(t.profile, { back: true, bell: false, trailing: "" })}${mTabs(t, -1)}`;

const tCard = (t, n, d, s, m, st, cta) =>
  `<article class="card col" style="gap:8px"><div class="row"><div class="grow h3">${n}</div><span class="status ${st}">${s}</span></div><div class="muted sm">${d}</div><div class="row">${I("users", "sm")}<span class="sm">${m}</span></div><div class="row" style="margin-top:4px">${cta}</div></article>`;
const tournBody = (t) =>
  `<div class="col" style="gap:12px">${tCard(t, t.tn1, t.tn1d, t.tn1s, t.tn1m, "ok", `<span class="btn primary grow">${t.reg}</span><span class="btn glassb grow">${I("trophy", "sm")}${t.rank}</span>`)}${tCard(t, t.tn2, t.tn2d, t.tn2s, t.tn2m, "warn", `<span class="btn glassb grow">${t.view}</span>`)}${tCard(t, t.tn3, t.tn3d, t.tn3s, t.tn3m, "info", `<span class="btn glassb grow">${t.view}</span>`)}</div>`;
const segT = (t) =>
  `<div class="seg glass">${t.tabsT.map((x, i) => `<div class="${i === 0 ? "on" : ""}">${x}</div>`).join("")}</div>`;
const mTourn = (t) =>
  `<div class="scroll"><div style="padding:116px 16px 120px" class="col"><div style="margin-bottom:12px">${segT(t)}</div>${tournBody(t)}</div></div>${mHead(t.tourneys)}${mTabs(t, -1)}`;

const convRow = (n, m, h, c, unread, on) =>
  `<div class="row" style="min-height:68px;padding:8px 12px;border-radius:18px;${on ? "background:rgb(var(--primary)/.12)" : ""}">${av(n[0] + (n.split(" ")[1]?.[0] ?? ""), c[0], c[1])}<div class="grow"><div class="${unread ? "b" : ""}">${n}</div><div class="sm ${unread ? "" : "muted"}" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${m}</div></div><div class="col" style="align-items:flex-end;gap:4px"><span class="muted xs">${h}</span>${unread ? `<span class="badge" style="background:rgb(var(--primary));color:rgb(var(--primary-fg))">${unread}</span>` : ""}</div></div>`;
const convList = (t) =>
  `${convRow(t.m1, t.m1t, t.m1h, ["#7c3aed", "#db2777"], 2, true)}${convRow(t.m2, t.m2t, t.m2h, ["#0f766e", "#0891b2"], 0)}${convRow(t.m3, t.m3t, t.m3h, ["#d97706", "#db2777"], 0)}`;
const bubble = (txt, me) =>
  `<div style="max-width:78%;align-self:${me ? "flex-end" : "flex-start"};padding:10px 14px;border-radius:20px ${me ? "20px 6px 20px" : "20px 20px 6px"};background:${me ? "rgb(var(--primary))" : "rgb(var(--surface))"};color:${me ? "rgb(var(--primary-fg))" : "rgb(var(--fg))"};border:1px solid ${me ? "transparent" : "rgb(var(--card-edge))"}">${txt}</div>`;
const mMsgs = (t) =>
  `<div class="scroll"><div style="padding:116px 12px 120px" class="col"><div class="input" style="margin:0 4px 8px;border-radius:22px">${I("search")}${t.search.split(",")[0]}</div>${convList(t)}</div></div>${mHead(t.messages)}${mTabs(t, 4)}`;
const notifRow = (t, n, s, tm, unread, c, ic) =>
  `<div class="row card" style="padding:12px 14px;align-items:flex-start">${av(ic, c[0], c[1], 44)}<div class="grow"><div class="${unread ? "b" : ""}">${n}</div><div class="muted sm">${s}</div><div class="muted xs" style="margin-top:2px">${tm}</div></div>${unread ? `<div class="col" style="align-items:flex-end;gap:6px"><span class="status info" style="min-height:24px">${t.newL}</span></div>` : ""}</div>`;
const notifBody = (t) =>
  `<div class="col" style="gap:10px"><div class="b muted sm" style="text-transform:none;margin-top:4px">${t.today}</div>${notifRow(t, t.n1, t.n1s, t.n1t, true, ["#7c3aed", "#db2777"], "LP")}${notifRow(t, t.n2, t.n2s, t.n2t, true, ["#d97706", "#db2777"], "MA")}<div class="b muted sm" style="margin-top:6px">${t.earlier}</div>${notifRow(t, t.n3, t.n3s, t.n3t, false, ["#0f766e", "#0891b2"], "SC")}${notifRow(t, t.n4, t.n4s, t.n4t, false, ["#2563eb", "#7c3aed"], "HG")}</div>`;
const mNotifs = (t) =>
  `<div class="scroll"><div style="padding:116px 16px 40px">${notifBody(t)}</div></div>${mHead(t.notifs, { back: true, bell: false, trailing: `<span class="btn ghost" style="min-height:40px;font-size:.9375rem;padding:0 12px">${I("check", "sm")}${t.markAll}</span>` })}`;

// Shell: shows content passing under glass bars (feed scrolled) with the tab bar badge and active capsule.
const mShell = (
  t,
) => `<div class="scroll"><div style="padding:56px 16px 120px" class="col"><div class="col" style="gap:12px;margin-top:-30px">${postCard(t, t.p1, t.p1t, t.p1l, true)}${postCard(t, t.p2, t.p2t, t.p2l, true)}</div></div></div>${mHead(t.feed)}${mTabs(t, 0)}
<div class="glass clear" style="position:absolute;left:50%;transform:translateX(-50%);bottom:130px;padding:6px 14px;border-radius:999px;z-index:21;font-size:.8125rem;font-weight:600">${t.shellNote}</div>`;

/* ---------- screens: web ---------- */
const wFeed = (
  t,
) => `${wBar(t, 0)}<div class="w-main"><div style="display:grid;grid-template-columns:1fr 340px;gap:20px;height:100%"><div class="col" style="gap:14px;overflow:hidden">
  <div class="row" style="gap:8px"><span class="chip on">${t.all}</span><span class="chip">${t.following}</span><span class="chip">${t.clubs}</span></div>
  <div class="card row">${av("QH")}<div class="input grow">${t.compose}</div><span class="btn primary">${t.post}</span></div>${postCard(t, t.p1, t.p1t, t.p1l, true)}</div>
  <aside class="col" style="gap:14px"><div class="card col" style="gap:12px"><div class="b">${t.side}</div><div class="row">${I("cal")}<div class="grow"><div class="b sm">${t.s1}</div><div class="muted xs">${t.s1m}</div></div></div><div class="hr"></div><div class="row">${I("cal")}<div class="grow"><div class="b sm">${t.s2}</div><div class="muted xs">${t.s2m}</div></div></div></div>${court(150, 20)}</aside></div></div>`;
const wCourts = (
  t,
) => `<div class="scroll" style="top:0">${mapArt(1280, 800)}${cluster(520, 250, 8, true)}${cluster(820, 210, 5)}${cluster(980, 420, 3)}${pinM(640, 330, true)}${pinM(600, 520)}${pinM(900, 560)}</div>${wBar(t, 2)}
<div class="glass strong col" style="position:absolute;left:32px;top:104px;bottom:32px;width:380px;border-radius:28px;padding:16px;gap:10px;z-index:10;overflow:hidden"><div class="input" style="border-radius:22px">${I("search")}${t.search}</div><div class="row" style="gap:8px;flex-wrap:wrap">${t.filters.map((f, i) => `<span class="chip ${i === 0 ? "on" : ""}">${f}</span>`).join("")}</div><div class="muted sm">${t.nearby}</div>${courtRow(t, t.cname, t.caddr)}<div class="hr"></div>${courtRow(t, t.lang === "vi" ? "Sân Cầu Giấy (mẫu)" : "Cau Giay Court (sample)", t.lang === "vi" ? "Cầu Giấy, Hà Nội" : "Cau Giay, Hanoi")}<div class="hr"></div>${courtRow(t, t.lang === "vi" ? "Sân Đống Đa (mẫu)" : "Dong Da Court (sample)", t.lang === "vi" ? "Đống Đa, Hà Nội" : "Dong Da, Hanoi")}</div>
<div class="glass strong" style="position:absolute;left:700px;top:420px;width:320px;border-radius:24px;padding:14px;z-index:10"><div class="b">${t.cname}</div><div class="sm">${I("star", "sm fill")} ${t.rating} · ${t.price}</div><div class="row" style="margin-top:6px"><span class="status ok">${I("check", "sm")}${t.open}</span><span class="muted xs">${t.sample}</span></div><div class="row" style="margin-top:10px"><span class="btn primary grow" style="min-height:44px">${t.view}</span></div></div>`;
const wCourt = (
  t,
) => `${wBar(t, 2)}<div class="w-main"><div style="display:grid;grid-template-columns:1fr 360px;gap:20px"><div class="col" style="gap:14px"><div style="position:relative">${court(300, 28)}<div class="row" style="position:absolute;left:16px;top:16px"><span class="btn glass strong" style="color:rgb(var(--fg))">${I("back", "sm")}${t.courts}</span></div></div>
  <div class="h1">${t.cname}</div><div class="muted">${t.caddr}</div><div class="row" style="gap:10px"><span class="status ok">${I("check", "sm")}${t.open}</span><span class="b">${I("star", "sm fill")} ${t.rating}</span><span class="muted sm">${t.reviews}</span></div>
  <div class="card col" style="gap:8px"><div class="b">${t.info}</div><div class="row">${I("clock", "sm")}<span class="sm">${t.hours}</span><span class="btn ghost" style="min-height:36px;font-size:.9375rem">${t.allHours}</span></div><div class="sm muted">${t.surface}</div></div></div>
  <aside class="glass strong col" style="border-radius:28px;padding:18px;gap:12px;align-self:start;position:sticky;top:104px"><div class="b muted sm">${t.from.split(" ")[0]}</div><div class="h2" style="margin-top:-8px">${t.from.replace(/^\S+ /, "")}</div><div class="hr"></div><div class="muted sm">${t.free}</div><span class="btn primary">${t.book}</span><span class="btn glassb">${t.write}</span></aside></div></div>`;
const wBooking = (
  t,
) => `${wBar(t, 2)}<div class="w-main"><div style="display:grid;grid-template-columns:1fr 360px;gap:20px"><div class="col" style="gap:12px"><div class="h2">${t.booking}</div><div class="muted">${t.cname} · ${t.lang === "vi" ? "Sân 3" : "Court 3"} · ${t.price}</div><div class="b">${t.pick}</div>${dayStrip(t)}<div class="b">${t.slots}</div>${slotsGrid(t, 6)}<div class="b">${t.payment}</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">${payOpt(t, "cash", t.payAt, t.payAtD, true)}${payOpt(t, "qr", t.vietqr, t.vietqrD, false)}</div></div>
  <aside class="glass strong col" style="border-radius:28px;padding:18px;gap:10px;align-self:start;position:sticky;top:104px"><div class="b">${t.sum}</div><div class="muted sm">${t.sumL}</div><div class="hr"></div><div class="row"><span class="grow muted">${t.total}</span><span class="h2">${t.lang === "en" ? "70,000 ₫" : "70.000 ₫"}</span></div><span class="btn primary">${t.confirm}</span><div class="muted xs">${t.hold}</div><div class="muted xs">${t.free}</div></aside></div></div>`;
const wProfile = (
  t,
) => `${wBar(t, 1)}<div class="w-main"><div style="display:grid;grid-template-columns:360px 1fr;gap:20px"><div class="card col" style="align-items:center;text-align:center;gap:6px;padding:24px;align-self:start">${av("QH", "#0f766e", "#0891b2", 96)}<div class="h2">${t.pname}</div><div class="muted">${t.plevel}</div><div class="muted sm">128 ${t.followers} · 214 ${t.matches}</div><div class="row" style="margin-top:10px"><span class="btn primary">${I("plus", "sm")}${t.follow}</span><span class="btn glassb">${I("msg", "sm")}${t.message}</span><span class="btn round ghost" aria-label="${t.more}">${I("dots")}</span></div></div>
  <div class="col" style="gap:14px"><div class="card col" style="gap:6px"><div class="row"><div class="b grow">${t.ratingT}</div><div class="h2" style="color:rgb(var(--primary))">1.482</div></div>${chart(700, 120)}<div class="sm muted">${t.ratingSum}</div></div><div class="card col"><div class="b">${t.recent}</div>${matchRow(t, true, t.dbl, "21-17, 21-18", "Lan & Hùng", "")}<div class="hr"></div>${matchRow(t, false, t.sgl, "19-21, 18-21", "Đức Anh", "")}<div class="hr"></div>${matchRow(t, true, t.dbl, "21-15, 21-19", "Minh & Vy", "")}<div class="hr"></div>${matchRow(t, true, t.sgl, "21-12, 21-16", "Bảo Long", "")}</div></div></div></div>`;
const wTourn = (t) =>
  `${wBar(t, 4)}<div class="w-main"><div class="row" style="margin-bottom:14px"><div class="h1 grow">${t.tourneys}</div>${segT(t).replace('class="seg glass"', 'class="seg glass" style="width:420px"')}</div><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px">${[
    [t.tn1, t.tn1d, t.tn1s, t.tn1m, "ok", `<span class="btn primary grow">${t.reg}</span>`],
    [t.tn2, t.tn2d, t.tn2s, t.tn2m, "warn", `<span class="btn glassb grow">${t.view}</span>`],
    [t.tn3, t.tn3d, t.tn3s, t.tn3m, "info", `<span class="btn glassb grow">${t.view}</span>`],
  ]
    .map((a) => tCard(t, ...a))
    .join("")}</div></div>`;
const wMsgs = (
  t,
) => `${wBar(t, 5)}<div class="w-main"><div style="display:grid;grid-template-columns:360px 1fr;gap:20px;height:640px"><div class="card col" style="gap:4px;padding:12px"><div class="input" style="border-radius:22px;margin-bottom:6px">${I("search")}${t.search.split(",")[0]}</div>${convList(t)}</div>
  <div class="card col" style="padding:0;overflow:hidden;position:relative"><div class="row" style="padding:12px 16px;border-bottom:1px solid rgb(var(--card-edge))">${av("LP", "#7c3aed", "#db2777", 40)}<div class="b grow">${t.m1}</div><span class="btn round ghost" aria-label="${t.more}">${I("dots")}</span></div><div class="col grow" style="padding:16px;gap:10px;justify-content:flex-end;padding-bottom:90px">${bubble(t.t1, false)}${bubble(t.t2, true)}${bubble(t.t3, false)}${bubble(t.t4, true)}</div>
  <div class="glass strong row" style="position:absolute;left:12px;right:12px;bottom:12px;border-radius:28px;padding:8px 8px 8px 16px"><div class="grow muted">${t.writeMsg}</div><span class="btn round primary" aria-label="send">${I("send", "sm")}</span></div></div></div></div>`;
const wNotifs = (t) =>
  `${wBar(t, 0)}<div class="w-main" style="width:760px"><div class="row" style="margin-bottom:12px"><div class="h1 grow">${t.notifs}</div><span class="btn glassb">${I("check", "sm")}${t.markAll}</span></div>${notifBody(t)}</div>`;
const wShell = (t) =>
  `${wBar(t, 0, { menu: true })}<div class="w-main"><div class="col" style="gap:14px;margin-top:-20px">${postCard(t, t.p1, t.p1t, t.p1l, true)}${postCard(t, t.p2, t.p2t, t.p2l, true)}</div></div><div class="glass clear" style="position:absolute;left:32px;bottom:24px;padding:6px 14px;border-radius:999px;font-size:.8125rem;font-weight:600;z-index:21">${t.shellNote}</div>`;

/* ---------- pages ---------- */
const SCREENS = {
  feed: { m: mFeed, w: wFeed },
  courts: { m: mCourts, w: wCourts },
  court: { m: mCourt, w: wCourt },
  booking: { m: mBooking, w: wBooking },
  profile: { m: mProfile, w: wProfile },
  tournaments: { m: mTourn, w: wTourn },
  messages: { m: mMsgs, w: wMsgs },
  notifications: { m: mNotifs, w: wNotifs },
  shell: { m: mShell, w: wShell },
};
const page = (cls, inner, { lang, title }) =>
  `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><title>${title}</title><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="../glass.css"></head><body><div class="screen ${cls}">${inner}${cls.includes("m") ? statusBar() : ""}</div></body></html>`;

const jobs = [];
const add = (screen, lang, plat, mode, extra = "") => {
  const name = `${screen}-${lang}-${plat === "m" ? "mobile" : "web"}${mode.includes("dark") ? "-dark" : ""}${extra ? "-" + extra.split(" ")[0] : ""}`;
  const t = T[lang];
  const cls = `${plat} ${mode} ${extra}`.trim();
  let inner = SCREENS[screen][plat](t);
  if (extra.includes("rt"))
    inner += `<div class="card" style="position:absolute;left:50%;transform:translateX(-50%);bottom:110px;z-index:30;padding:6px 14px;border-radius:999px;font-size:.8125rem;font-weight:600">${t.rtNote}</div>`;
  writeFileSync(
    join(root, "html", name + ".html"),
    page(cls, inner, { lang, title: `${screen} ${lang} ${plat}` }),
  );
  jobs.push({ name, plat, ax: extra.includes("ax") });
};
for (const lang of ["vi", "en"])
  for (const s of Object.keys(SCREENS)) {
    add(s, lang, "m", "");
    add(s, lang, "w", "");
    add(s, lang, "m", "dark");
    if (["feed", "courts", "shell"].includes(s)) add(s, lang, "w", "dark");
  }
for (const lang of ["vi", "en"]) {
  add("feed", lang, "m", "", "rt");
  add("shell", lang, "m", "dark", "rt");
  add("shell", lang, "m", "", "ax");
}
writeFileSync(join(root, "jobs.json"), JSON.stringify(jobs, null, 1));
console.log(jobs.length, "pages");

if (process.argv.includes("--png")) {
  const { chromium } = await import(process.env.PW_MODULE ?? "playwright");
  const b = await chromium.launch(
    process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {},
  );
  for (const j of jobs) {
    const ctx = await b.newContext({
      viewport: j.plat === "m" ? { width: 390, height: 844 } : { width: 1280, height: 800 },
      deviceScaleFactor: j.plat === "m" ? 2 : 1,
    });
    const pg = await ctx.newPage();
    await pg.goto("file://" + join(root, "html", j.name + ".html"));
    if (j.ax)
      await pg.addStyleTag({
        content:
          ":root{--fs:32px} .m-tab{font-size:13.5px!important;height:72px!important} .m-tabs{height:84px!important;left:10px!important;right:10px!important} .m-tab svg{width:26px;height:26px} .m-tabs+.home-ind{bottom:7px}",
      });
    await pg.screenshot({ path: join(root, "png", j.name + ".png") });
    await ctx.close();
  }
  await b.close();
}
