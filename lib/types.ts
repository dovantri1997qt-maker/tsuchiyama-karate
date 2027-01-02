export type UserRole = 'admin' | 'coach' | 'member';

export type Profile = {
  id: string;
  email: string | null;
  display_name: string | null;
  role: UserRole;
  member_id: string | null;
  created_at: string;
};

export type Member = {
  id: string;
  code: string;
  name: string;
  dob: string | null;
  gender: string | null;
  parent: string | null;
  phone: string | null;
  facebook: string | null;
  belt: string | null;
  join_date: string | null;
  status: string;
  /** Ngày nghỉ (nếu đã nghỉ) — dùng để biết thành viên còn thuộc quỹ lớp của năm nào. */
  leave_date: string | null;
  /** id của loại đơn giá quỹ lớp (trong settings.dues_price_types) áp dụng cho thành viên này. */
  price_type_id: string | null;
  note: string | null;
  photo_url: string | null;
  achievements: string | null;
  created_at: string;
};

/** Dữ liệu công khai của 1 thành viên (view members_public) — dùng cho khách chưa đăng nhập. */
export type MemberPublic = {
  id: string;
  code: string;
  name: string;
  dob: string | null;
  gender: string | null;
  belt: string | null;
  join_date: string | null;
  status: string;
  photo_url: string | null;
  achievements: string | null;
};

export type Due = {
  id: string;
  year: number;
  member_id: string;
  month: number;
  /** Ký hiệu trạng thái (mã trong settings.due_symbols) — không còn chỉ giới hạn ở 'O'/'X'. */
  status: string;
  /** Số tiền đã khoá tại thời điểm đánh dấu — không đổi khi đơn giá sau này thay đổi. */
  amount: number | null;
};

/** Một loại đơn giá quỹ lớp (có thể có nhiều mức khác nhau, ví dụ gia đình nhiều bé). */
export type DuesPriceType = { id: string; label: string; amount: number };

/** Một ký hiệu tự chọn cho bảng đóng quỹ hàng tháng. counts=true nghĩa là tính tiền vào quỹ. */
export type DueSymbol = { code: string; label: string; counts: boolean };

export type MoneyEntry = {
  id: string;
  year: number;
  content: string;
  person: string | null;
  happened_on: string | null;
  amount: number;
  note: string | null;
  created_at: string;
};

export type Practice = {
  id: string;
  happened_on: string;
  time_range: string | null;
  room: string | null;
  note: string | null;
};

export type PostBlock = { type: 'text'; text: string } | { type: 'image'; url: string };

export type Post = {
  id: string;
  title: string | null;
  body: string | null;
  image_url: string | null;
  blocks: PostBlock[] | null;
  created_at: string;
};

export type RegistrationLead = {
  id: string;
  full_name: string;
  dob: string | null;
  phone: string | null;
  email: string | null;
  facebook: string | null;
  created_at: string;
};

export type Comment = {
  id: string;
  post_id: string;
  name: string | null;
  email: string;
  content: string;
  created_at: string;
};

export type DocItem = {
  id: string;
  kind: 'pdf' | 'video';
  title: string;
  file_url: string | null;
  youtube_url: string | null;
  note: string | null;
  created_at: string;
};

export const BELTS = [
  'Trắng', 'Cam', 'Vàng', 'Xanh lục', 'Xanh dương', 'Đai tím',
  'Đai đỏ', 'Đai nâu', 'Huyền đai', 'Huyền đai nhị đẳng', 'Huyền đai tam đẳng',
] as const;

export const BELT_COLOR: Record<string, string> = {
  'Trắng': '#f3f1e9', 'Cam': '#e08a2e', 'Vàng': '#e8c547', 'Xanh lục': '#3f8f4f',
  'Xanh dương': '#2f6fa8', 'Đai tím': '#7b4f9e', 'Đai đỏ': '#a73f39', 'Đai nâu': '#6b4a33',
  'Huyền đai': '#1c2030', 'Huyền đai nhị đẳng': '#1c2030', 'Huyền đai tam đẳng': '#1c2030',
};

export const STATUSES = ['Đang tập', 'Tạm nghỉ', 'Về VN', 'Đã nghỉ'] as const;

export type ChatMessage = {
  id: string;
  sender_id: string;
  sender_name: string;
  content: string;
  created_at: string;
  pinned: boolean;
  image_url: string | null;
};

/** 1 trình duyệt/tab đang mở trang web — dùng để admin xem ai đang hoạt động + đếm khách ẩn danh. */
export type Presence = {
  session_id: string;
  user_id: string | null;
  display_name: string | null;
  role: string | null;
  path: string | null;
  last_seen: string;
};

/** 1 tài khoản đang online (đã gộp các tab trùng) — dùng để hiện số người đang online trong Chat. */
export type OnlineAccount = {
  user_id: string;
  display_name: string | null;
  role: string | null;
};

export type NewsfeedPost = {
  id: string;
  author_id: string;
  author_name: string;
  title: string;
  body: string | null;
  image_url: string | null;
  blocks: PostBlock[] | null;
  created_at: string;
};

export type NewsfeedComment = {
  id: string;
  post_id: string;
  author_id: string;
  author_name: string;
  content: string;
  created_at: string;
};

/** Hồ sơ công khai tối thiểu (view profiles_public) — dùng để chọn người nhắn tin, không có email. */
export type PublicProfile = {
  id: string;
  display_name: string | null;
  role: string | null;
  member_id: string | null;
};

/** 1 tin nhắn riêng (1-1) giữa 2 tài khoản. */
export type DirectMessage = {
  id: string;
  sender_id: string;
  recipient_id: string;
  content: string;
  image_url: string | null;
  created_at: string;
  read_at: string | null;
};

/** 1 mốc "đã ẩn cuộc trò chuyện tới thời điểm này" của CHÍNH user_id — giống Zalo/Messenger: chỉ ẩn
 * khỏi màn hình của người đó, không đụng tới tin nhắn thật trong database, nên người kia không bị
 * ảnh hưởng gì. */
export type DmClear = {
  other_user_id: string;
  cleared_before: string;
};
