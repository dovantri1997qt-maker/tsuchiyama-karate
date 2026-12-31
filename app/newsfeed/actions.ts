'use server';

import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getSessionProfile } from '@/lib/auth';
import { revalidatePath } from 'next/cache';

const MAX_IMAGE_BYTES = 6 * 1024 * 1024; // chốt chặn an toàn — ảnh đã nén ở trình duyệt nên thường nhỏ hơn nhiều.
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

/** Đăng bài mới lên Newsfeed — bất kỳ tài khoản nào đã đăng nhập (không riêng admin/HLV). */
export async function createNewsfeedPost(formData: FormData) {
  const session = await getSessionProfile();
  if (!session) throw new Error('Vui lòng đăng nhập để đăng bài.');

  const title = String(formData.get('title') || '').trim();
  if (!title) throw new Error('Vui lòng nhập tiêu đề.');
  const content = String(formData.get('content') || '').trim();

  let image_url: string | null = null;
  const file = formData.get('image') as File | null;
  if (file && file.size > 0) {
    if (!ALLOWED_TYPES.includes(file.type)) throw new Error('Chỉ hỗ trợ ảnh JPEG, PNG, WEBP hoặc GIF.');
    if (file.size > MAX_IMAGE_BYTES) throw new Error('Ảnh quá lớn (tối đa 6MB sau khi nén).');
    const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : file.type === 'image/gif' ? 'gif' : 'jpg';
    const path = `newsfeed/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const admin = createAdminClient();
    const { error: upErr } = await admin.storage.from('media').upload(path, file, { contentType: file.type });
    if (upErr) throw new Error('Tải ảnh lên thất bại: ' + upErr.message);
    image_url = admin.storage.from('media').getPublicUrl(path).data.publicUrl;
  }

  // author_id/author_name được trigger set_newsfeed_author() tự gán từ phiên đăng nhập ở server,
  // không cần (và không nên) gửi lên từ đây.
  const supabase = createClient();
  const { error } = await supabase.from('newsfeed_posts').insert({
    title,
    content: content || null,
    image_url,
  });
  if (error) throw new Error(error.message);
  revalidatePath('/newsfeed');
}

/** Xoá bài — RLS chỉ cho phép chủ bài hoặc admin/HLV; người khác sẽ bị chặn ở tầng Supabase. */
export async function deleteNewsfeedPost(id: string) {
  const session = await getSessionProfile();
  if (!session) throw new Error('Vui lòng đăng nhập.');
  const supabase = createClient();
  const { error } = await supabase.from('newsfeed_posts').delete().eq('id', id);
  if (error) throw new Error('Không thể xoá bài này (có thể không phải bài của bạn).');
  revalidatePath('/newsfeed');
}
