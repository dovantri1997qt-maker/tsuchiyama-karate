'use server';

import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getSessionProfile, isAdmin, isStaff } from '@/lib/auth';
import { revalidatePath } from 'next/cache';
import { deleteMediaByPublicUrls } from '@/lib/storage';
import { sendPushToUsers } from '@/lib/push';
import type { ChatMessage } from '@/lib/types';

const MAX_NAME_LEN = 30;
const MAX_IMAGE_BYTES = 6 * 1024 * 1024; // chốt chặn an toàn — ảnh đã nén ở trình duyệt nên thường nhỏ hơn nhiều.
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_REMINDER_LEN = 500;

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

/** Xóa nhiều tin nhắn đã chọn trong Chat chung — RLS (chat_delete_own_or_admin) đảm bảo ai cũng xóa
 * được tin của chính mình, còn xóa tin của NGƯỜI KHÁC thì chỉ admin mới được phép (HLV không còn
 * quyền này). .select('image_url') để biết tin nào có kèm ảnh, dọn luôn ảnh đó khỏi Storage — tin
 * nhắn chat chung xóa là mất hẳn, không giữ lại gì (khác với tin nhắn riêng chỉ "ẩn"). */
export async function deleteChatMessages(ids: string[]) {
  const session = await getSessionProfile();
  if (!session) throw new Error('Vui lòng đăng nhập.');
  if (!ids.length) return;
  const supabase = createClient();
  const { data: deleted, error } = await supabase.from('chat_messages').delete().in('id', ids).select('image_url');
  if (error) throw new Error('Không thể xóa các tin nhắn đã chọn.');
  await deleteMediaByPublicUrls((deleted || []).map((r) => r.image_url));
  revalidatePath('/chat');
}

/** Xóa TOÀN BỘ tin nhắn trong phòng Chat chung — CHỈ ADMIN được phép (HLV và thành viên không được).
 * Nút này chỉ hiện cho admin ở giao diện, và kiểm tra lại role ở đây (không chỉ dựa vào RLS) để chắc
 * chắn không ai gọi thẳng action này mà né qua giao diện được. Xóa xong thì tin nhắn mất hẳn khỏi
 * database, ảnh đính kèm cũng được dọn khỏi Storage luôn. */
export async function deleteAllChatMessages() {
  const session = await getSessionProfile();
  if (!session) throw new Error('Vui lòng đăng nhập.');
  if (!isAdmin(session.profile.role)) throw new Error('Chỉ admin mới được xóa toàn bộ tin nhắn.');
  const supabase = createClient();
  const { data: deleted, error } = await supabase.from('chat_messages').delete().not('id', 'is', null).select('image_url');
  if (error) throw new Error('Không thể xóa toàn bộ tin nhắn.');
  await deleteMediaByPublicUrls((deleted || []).map((r) => r.image_url));
  revalidatePath('/chat');
}

/** "Nhắc lịch tập" — chỉ admin/HLV được dùng. Đăng 1 tin nhắn (tự ghim luôn cho dễ thấy) vào phòng
 * chat chung, ĐỒNG THỜI gửi thông báo đẩy cho TẤT CẢ thành viên khác (kể cả khi họ không mở web lúc
 * đó) — khác với tin nhắn chat bình thường (không đẩy thông báo, tránh làm phiền vì chat có thể
 * nhiều tin). Bấm vào thông báo sẽ mở tới phòng chat chung (url: '/chat' trong payload). */
export async function sendTrainingReminder(content: string): Promise<ChatMessage> {
  const session = await getSessionProfile();
  if (!session) throw new Error('Vui lòng đăng nhập.');
  if (!isStaff(session.profile.role)) throw new Error('Chỉ admin/HLV mới được nhắc lịch tập.');

  const text = content.trim();
  if (!text) throw new Error('Chưa nhập nội dung nhắc lịch tập.');
  if (text.length > MAX_REMINDER_LEN) throw new Error(`Nội dung quá dài (tối đa ${MAX_REMINDER_LEN} ký tự).`);

  const supabase = createClient();
  const { data: inserted, error: insertErr } = await supabase
    .from('chat_messages')
    .insert({ content: `🔔 NHẮC LỊCH TẬP\n${text}`, pinned: true })
    .select()
    .single();
  if (insertErr) throw new Error('Gửi lời nhắc thất bại, thử lại nhé.');

  // Gửi thông báo đẩy cho mọi tài khoản khác — best-effort, không để lỗi gửi thông báo làm hỏng
  // việc đã đăng thành công vào chat (tin nhắn trong chat là phần chắc chắn phải có).
  try {
    const admin = createAdminClient();
    const { data: others } = await admin.from('profiles').select('id').neq('id', session.userId);
    if (others?.length) {
      await sendPushToUsers(
        others.map((p) => p.id),
        { title: '🔔 Nhắc lịch tập', body: text, url: '/chat' }
        // Không truyền relevantPaths để bỏ qua theo trang đang mở — khác với tin nhắn riêng (tự
        // hiện ngay trên đúng màn hình đang mở), nhắc lịch tập là thông báo quan trọng nên cứ gửi
        // cho chắc, dù người nhận có đang mở đúng /chat hay không.
      );
    }
  } catch (err) {
    console.error('[chat] Gửi thông báo nhắc lịch tập thất bại:', err);
  }

  revalidatePath('/chat');
  return inserted as ChatMessage;
}
