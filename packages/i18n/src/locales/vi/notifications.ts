export const notifications = {
  today: "Hôm nay",
  yesterday: "Hôm qua",
  loadMore: "Xem thêm",
  loading: "Đang tải…",
  unreadDot: "Chưa đọc",
  unreadNew: "Mới",
  text: {
    like: {
      one: "{{name}} đã thích bài của bạn",
      oneOther: "{{name}} và 1 người khác đã thích bài của bạn",
      many: "{{name}} và {{count}} người khác đã thích bài của bạn",
    },
    comment: {
      one: "{{name}} đã bình luận về bài viết",
      oneOther: "{{name}} và 1 người khác đã bình luận",
      many: "{{name}} và {{count}} người khác đã bình luận",
    },
    message: "{{name}} đã nhắn tin cho bạn",
    invite: {
      received: "{{name}} đã mời bạn chơi cầu lông",
      accepted: "{{name}} đã chấp nhận lời mời của bạn",
      declined: "{{name}} đã từ chối lời mời của bạn",
      cancelled: "{{name}} đã hủy lời mời",
      expired: "Lời mời đã hết hạn",
    },
    warning: "Quản trị viên đã gửi cảnh báo: {{note}}",
    warningNoNote: "Quản trị viên đã gửi cho bạn một cảnh báo",
  },
} as const;
