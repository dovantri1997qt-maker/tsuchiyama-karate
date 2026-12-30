// Danh mục các khối cố định có thể đổi thứ tự / ẩn-hiện ở Trang chủ và Giới thiệu.
// Thêm khối mới ở đây và trong page.tsx tương ứng — thứ tự mặc định áp dụng cho ai chưa từng lưu tuỳ chỉnh.

export type PageLayoutConfig = { order: string[]; hidden: string[] };
export type PageLayoutSettings = { home?: PageLayoutConfig; about?: PageLayoutConfig };

export const HOME_BLOCKS: { id: string; label: string }[] = [
  { id: 'hero', label: 'Ảnh bìa (Hero)' },
  { id: 'group_photo', label: 'Ảnh toàn đội' },
  { id: 'intro', label: 'Giới thiệu ngắn' },
  { id: 'coaches', label: 'Đội ngũ HLV' },
  { id: 'training_photo', label: 'Ảnh buổi tập' },
  { id: 'cta2', label: 'Kêu gọi hành động (khối 2)' },
  { id: 'connect', label: 'Khối kết nối' },
  { id: 'recent_posts', label: 'Hoạt động gần đây' },
];

export const ABOUT_BLOCKS: { id: string; label: string }[] = [
  { id: 'dojo_intro', label: 'Giới thiệu võ đường' },
  { id: 'clubs', label: 'Các câu lạc bộ trực thuộc' },
  { id: 'coaches', label: 'Đội ngũ huấn luyện viên' },
  { id: 'registration', label: 'Cách đăng ký tham gia' },
];

// Ghép thứ tự đã lưu với danh mục đầy đủ — khối mới (chưa từng lưu) sẽ được thêm vào cuối, khối đã xoá khỏi danh mục sẽ bị bỏ qua.
export function resolveOrder(defaultIds: string[], saved?: string[]): string[] {
  const validSaved = (saved || []).filter((id) => defaultIds.includes(id));
  const missing = defaultIds.filter((id) => !validSaved.includes(id));
  return [...validSaved, ...missing];
}
