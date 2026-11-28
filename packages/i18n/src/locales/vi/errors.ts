export const errors = {
  generic: "Đã có lỗi xảy ra. Vui lòng thử lại.",
  network: "Không có kết nối mạng.",
  notFound: "Không tìm thấy nội dung.",
  unauthorized: "Bạn cần đăng nhập để tiếp tục.",
  pageError: {
    title: "Đã có lỗi xảy ra",
    description: "Trang này không tải được. Bạn có thể thử lại hoặc quay về trang chủ.",
    retry: "Thử lại",
    home: "Về trang chủ",
  },
  pageNotFound: {
    title: "Không tìm thấy trang",
    description: "Trang bạn tìm không tồn tại hoặc đã được chuyển đi.",
    home: "Về trang chủ",
  },
} as const;
