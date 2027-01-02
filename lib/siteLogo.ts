import { createAdminClient } from '@/lib/supabase/admin';

/** Key lưu trong bảng site_content (key/value có sẵn, dùng chung với trang Sửa nội dung). */
export const APP_LOGO_CONTENT_KEY = 'app_logo';

/** Đọc URL logo app admin đã tự tải lên (nếu có) — dùng trong các file icon (favicon, PWA) để vẽ
 * logo thật thay cho chữ "空" mặc định. Trả về null nếu chưa có logo tùy chỉnh, hoặc nếu đọc lỗi
 * (không để một lần đọc lỗi làm hỏng cả favicon của site). */
export async function getCustomLogoUrl(): Promise<string | null> {
  try {
    const admin = createAdminClient();
    const { data } = await admin
      .from('site_content')
      .select('value')
      .eq('key', APP_LOGO_CONTENT_KEY)
      .maybeSingle();
    const url = (data?.value as { url?: string } | null)?.url;
    return typeof url === 'string' && url ? url : null;
  } catch {
    return null;
  }
}
