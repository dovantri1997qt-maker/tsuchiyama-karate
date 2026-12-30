// Địa chỉ gốc của website, dùng cho SEO (sitemap, robots.txt, thẻ Open Graph...).
// Khi gắn tên miền riêng, chỉ cần thêm biến môi trường NEXT_PUBLIC_SITE_URL (vd: https://tsuchiyamakarate.com)
// vào Vercel (Settings → Environment Variables) rồi deploy lại — mọi nơi dùng SITE_URL sẽ tự cập nhật theo.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://tsuchiyama-karate.vercel.app').replace(/\/+$/, '');

export const SITE_NAME = 'Tsuchiyama Karate';
export const SITE_DESCRIPTION =
  'Võ đường & câu lạc bộ Tsuchiyama Karate tại Nhật Bản — giới thiệu võ đường, lịch tập, hoạt động, tài liệu và bài quyền, thông tin đăng ký tập luyện.';
