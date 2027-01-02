'use server';

import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getSessionProfile, isAdmin } from '@/lib/auth';
import { deleteMediaByPublicUrls } from '@/lib/storage';
import { APP_LOGO_CONTENT_KEY } from '@/lib/siteLogo';
import { revalidatePath } from 'next/cache';

const MAX_LOGO_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

// Đổi logo app là thay đổi thương hiệu của cả website — chỉ admin được phép (HLV không có quyền
// này, khác với sửa nội dung trang thông thường).
async function requireAdmin() {
  const session = await getSessionProfile();
  if (!session || !isAdmin(session.profile.role)) throw new Error('Chỉ admin mới được đổi logo app.');
}

/** Admin tự tải logo mới lên — lưu ảnh gốc vào Storage (bucket "media", không nén/convert để giữ
 * nguyên nền trong suốt nếu có) và ghi URL vào site_content (key "app_logo"). Các icon (favicon,
 * icon PWA...) đọc giá trị này mỗi lần có request nên logo mới hiện ra ngay, không cần build lại. */
export async function uploadAppLogo(formData: FormData): Promise<string> {
  await requireAdmin();
  const file = formData.get('logo') as File | null;
  if (!file || !file.size) throw new Error('Chưa chọn ảnh logo.');
  if (!ALLOWED_TYPES.includes(file.type)) throw new Error('Chỉ hỗ trợ ảnh PNG, JPEG hoặc WEBP.');
  if (file.size > MAX_LOGO_BYTES) throw new Error('Ảnh quá lớn (tối đa 5MB). Nên dùng ảnh vuông, nền trong suốt nếu có.');

  const supabase = createClient();
  const { data: current } = await supabase
    .from('site_content')
    .select('value')
    .eq('key', APP_LOGO_CONTENT_KEY)
    .maybeSingle();
  const oldUrl = (current?.value as { url?: string } | null)?.url;

  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const path = `branding/logo-${Date.now()}.${ext}`;
  const admin = createAdminClient();
  const { error: upErr } = await admin.storage.from('media').upload(path, file, { contentType: file.type });
  if (upErr) throw new Error('Tải ảnh lên thất bại: ' + upErr.message);
  const url = admin.storage.from('media').getPublicUrl(path).data.publicUrl;

  const { error } = await supabase
    .from('site_content')
    .upsert({ key: APP_LOGO_CONTENT_KEY, value: { url } }, { onConflict: 'key' });
  if (error) throw new Error(error.message);

  if (oldUrl && oldUrl !== url) await deleteMediaByPublicUrls([oldUrl]);

  revalidatePath('/quan-tri/logo');
  return url;
}

/** Khôi phục lại logo mặc định (chữ "空" vẽ bằng code) — xóa ảnh đã tải lên khỏi Storage luôn. */
export async function resetAppLogo() {
  await requireAdmin();
  const supabase = createClient();
  const { data: current } = await supabase
    .from('site_content')
    .select('value')
    .eq('key', APP_LOGO_CONTENT_KEY)
    .maybeSingle();
  const oldUrl = (current?.value as { url?: string } | null)?.url;

  const { error } = await supabase.from('site_content').delete().eq('key', APP_LOGO_CONTENT_KEY);
  if (error) throw new Error(error.message);
  if (oldUrl) await deleteMediaByPublicUrls([oldUrl]);

  revalidatePath('/quan-tri/logo');
}
