/**
 * Giới hạn tổng số tin nhắn (gửi + nhận cộng lại) mà hộp thư riêng của MỖI tài khoản
 * được lưu cùng lúc, để dữ liệu không phình to vô hạn. "Vừa đủ" cho nhu cầu nhắn tin
 * thông thường trong CLB — khi đầy, tài khoản đó phải tự dọn bớt tin nhắn mới gửi tiếp được.
 */
export const DM_MESSAGE_LIMIT = 300;
