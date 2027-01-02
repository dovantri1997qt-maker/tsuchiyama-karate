/**
 * Giới hạn tổng số tin nhắn (gửi + nhận cộng lại) mà hộp thư riêng của MỖI tài khoản
 * được lưu cùng lúc, để dữ liệu không phình to vô hạn. Đặt khá cao — vài nghìn tin nhắn
 * chữ chỉ tốn vài MB, không đáng lo — nên gần như sẽ không ai chạm tới giới hạn này trong
 * thực tế. Khi đầy (hiếm khi xảy ra), tài khoản đó phải tự dọn bớt tin nhắn mới gửi tiếp được.
 */
export const DM_MESSAGE_LIMIT = 5000;

/** Mở 1 cuộc trò chuyện: chỉ tải sẵn bấy nhiêu tin GẦN NHẤT để trang mở nhanh, dù lịch sử
 * trò chuyện có dài bao nhiêu năm đi nữa. Tin cũ hơn vẫn còn nguyên trong database, chỉ là
 * chưa hiện ra — xem bằng nút "Tải thêm tin cũ hơn". */
export const DM_INITIAL_PAGE_SIZE = 30;

/** Mỗi lần bấm "Tải thêm tin cũ hơn" thì tải thêm bấy nhiêu tin. */
export const DM_OLDER_PAGE_SIZE = 50;
