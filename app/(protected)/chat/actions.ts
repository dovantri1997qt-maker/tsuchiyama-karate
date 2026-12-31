'use server';

import { createAdminClient } from '@/lib/supabase/admin';
import { getSessionProfile } from '@/lib/auth';
import { revalidatePath } from 'next/cache';

const MAX_NAME_LEN = 30;
const MAX_IMAGE_BYTES = 6 * 1024 * 1024; // chốt chặn an toàn — ảnh đã nén ở trình duyệt nên thường nhỏ hơn nhiều.
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

// Cho phép người dùng tự đổi biệt danh hiển thị trong chat (chỉ sửa đúng display_name của chính mình).
export async function updateMyDisplayName(formData: FormData) {
  const session = await getSessionProfile();
  if (!session) throw new Error('Vui lòng đăng nhập.');

  let name = String(formData.get('display_name') || '').trim();
  if (name.length > MAX_NAME_LEN) name = name.slice(0, MAX_NAME_LEN);

  const admin = createAdminClient();
  const { error } = await admin.from('profiles').update({ display_name: name || null }).eq('id', session.userId);
  if (error) throw new Error(error.message);
  revalidatePath('/chat');
  return name;
}

// Nhận ảnh đã được nén sẵn ở trình duyệt, lưu vào bucket "media" (dùng chung với ảnh hoạt động/bài viết).
export async function uploadChatImage(formData: FormData) {
  const session = await getSessionProfile();
  if (!session) throw new Error('Vui lòng đăng nhập.');

  const file = formData.get('image') as File | null;
  if (!file || file.size === 0) throw new Error('Không có ảnh nào được gửi.');
  if (!ALLOWED_TYPES.includes(file.type)) throw new Error('Chỉ hỗ trợ ảnh JPEG, PNG, WEBP hoặc GIF.');
  if (file.size > MAX_IMAGE_BYTES) throw new Error('Ảnh quá lớn (tối đa 6MB sau khi nén).');

  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : file.type === 'image/gif' ? 'gif' : 'jpg';
  const path = `chat/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

  const admin = createAdminClient();
  const { error: upErr } = await admin.storage.from('media').upload(path, file, { contentType: file.type });
  if (upErr) throw new Error('Tải ảnh lên thất bại: ' + upErr.message);

  return admin.storage.from('media').getPublicUrl(path).data.publicUrl;
}
