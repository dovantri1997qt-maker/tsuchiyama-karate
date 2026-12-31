'use server';

import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getSessionProfile } from '@/lib/auth';
import { revalidatePath } from 'next/cache';

const MAX_IMAGE_BYTES = 6 * 1024 * 1024; // ảnh đã nén ở trình duyệt nên thường nhỏ hơn nhiều.
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

/** Gửi 1 tin nhắn riêng cho 1 tài khoản khác. Ảnh (nếu có) đã được nén sẵn ở trình duyệt. */
export async function sendDirectMessage(recipientId: string, formData: FormData) {
  const session = await getSessionProfile();
  if (!session) throw new Error('Vui lòng đăng nhập.');
  if (!recipientId || recipientId === session.userId) throw new Error('Người nhận không hợp lệ.');

  const content = String(formData.get('content') || '').trim();
  const file = formData.get('image') as File | null;
  let image_url: string | null = null;

  if (file && file.size > 0) {
    if (!ALLOWED_TYPES.includes(file.type)) throw new Error('Chỉ hỗ trợ ảnh JPEG, PNG, WEBP hoặc GIF.');
    if (file.size > MAX_IMAGE_BYTES) throw new Error('Ảnh quá lớn (tối đa 6MB sau khi nén).');
    const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : file.type === 'image/gif' ? 'gif' : 'jpg';
    const path = `tin-nhan/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const admin = createAdminClient();
    const { error: upErr } = await admin.storage.from('media').upload(path, file, { contentType: file.type });
    if (upErr) throw new Error('Tải ảnh lên thất bại: ' + upErr.message);
    image_url = admin.storage.from('media').getPublicUrl(path).data.publicUrl;
  }

  if (!content && !image_url) throw new Error('Vui lòng nhập nội dung hoặc đính kèm ảnh.');

  // sender_id được trigger set_dm_sender() tự gán từ phiên đăng nhập ở server.
  const supabase = createClient();
  const { error } = await supabase.from('direct_messages').insert({
    recipient_id: recipientId,
    content: content || '',
    image_url,
  });
  if (error) throw new Error(error.message);
  revalidatePath('/tin-nhan');
  revalidatePath(`/tin-nhan/${recipientId}`);
}

/** Đánh dấu đã đọc toàn bộ tin nhắn của 1 cuộc trò chuyện (tin do người kia gửi cho mình). */
export async function markThreadRead(otherUserId: string) {
  const session = await getSessionProfile();
  if (!session) return;
  const supabase = createClient();
  await supabase
    .from('direct_messages')
    .update({ read_at: new Date().toISOString() })
    .eq('recipient_id', session.userId)
    .eq('sender_id', otherUserId)
    .is('read_at', null);
  revalidatePath('/tin-nhan');
}

/** Số tin nhắn chưa đọc — dùng để hiện huy hiệu ở menu điều hướng. */
export async function getUnreadDmCount(): Promise<number> {
  const session = await getSessionProfile();
  if (!session) return 0;
  const supabase = createClient();
  const { count } = await supabase
    .from('direct_messages')
    .select('id', { count: 'exact', head: true })
    .eq('recipient_id', session.userId)
    .is('read_at', null);
  return count || 0;
}

/** Thu hồi tin nhắn — RLS chỉ cho phép người gửi hoặc admin/HLV. */
export async function deleteDirectMessage(id: string, otherUserId: string) {
  const session = await getSessionProfile();
  if (!session) throw new Error('Vui lòng đăng nhập.');
  const supabase = createClient();
  const { error } = await supabase.from('direct_messages').delete().eq('id', id);
  if (error) throw new Error('Không thể xoá tin nhắn này.');
  revalidatePath(`/tin-nhan/${otherUserId}`);
}
