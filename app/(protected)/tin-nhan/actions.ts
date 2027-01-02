'use server';

import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getSessionProfile } from '@/lib/auth';
import { revalidatePath } from 'next/cache';
import { DM_MESSAGE_LIMIT } from '@/lib/dmLimit';
import { sendPushToUser } from '@/lib/push';
import { waitUntil } from '@vercel/functions';
import { deleteMediaByPublicUrls } from '@/lib/storage';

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

  const supabase = createClient();

  // Giới hạn dung lượng hộp thư của từng tài khoản: đếm tổng số tin (gửi + nhận) của NGƯỜI GỬI.
  // Đầy thì chặn gửi tiếp, yêu cầu tự dọn bớt (xóa tất cả hoặc chọn nhiều tin để xóa).
  const { count: mineCount } = await supabase
    .from('direct_messages')
    .select('id', { count: 'exact', head: true })
    .or(`sender_id.eq.${session.userId},recipient_id.eq.${session.userId}`);
  if ((mineCount || 0) >= DM_MESSAGE_LIMIT) {
    throw new Error(
      `Hộp thư của bạn đã đầy (tối đa ${DM_MESSAGE_LIMIT} tin nhắn). Vui lòng xóa bớt tin nhắn (chọn nhiều tin để xóa, hoặc xóa tất cả trong trang Tài khoản) trước khi gửi tiếp.`
    );
  }

  // sender_id được trigger set_dm_sender() tự gán từ phiên đăng nhập ở server.
  // .select().single() để lấy lại đúng dòng vừa lưu — trả về cho client hiện ngay lập tức,
  // không phải chờ/phụ thuộc vào kênh Realtime (vốn có thể chậm hoặc không ổn định).
  const { data: inserted, error } = await supabase
    .from('direct_messages')
    .insert({
      recipient_id: recipientId,
      content: content || '',
      image_url,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  revalidatePath('/tai-khoan');
  revalidatePath(`/tin-nhan/${recipientId}`);

  // Gửi thông báo đẩy ở "nền" — KHÔNG await trực tiếp, để không làm chậm việc gửi tin nhắn
  // (gửi thông báo có thể mất vài giây do phải gọi ra dịch vụ đẩy thông báo bên ngoài).
  // waitUntil cho Vercel biết: vẫn giữ hàm chạy thêm chút để gửi xong, nhưng người dùng
  // không phải chờ — request trả lời ngay sau khi tin nhắn đã lưu xong.
  const senderName = session.profile.display_name || 'Một thành viên';
  waitUntil(
    sendPushToUser(
      recipientId,
      {
        title: `Tin nhắn mới từ ${senderName}`,
        body: content ? content.slice(0, 120) : 'Đã gửi một ảnh',
        url: `/tin-nhan/${session.userId}`,
      },
      // Chỉ bỏ qua thông báo đẩy nếu người nhận đang mở ĐÚNG trang trò chuyện với mình (sẽ tự thấy
      // tin nhắn ngay). Nếu họ đang ở trang khác trên web (Tài liệu, Thành viên...) vẫn phải báo,
      // vì lúc đó họ không có cách nào khác để biết có tin nhắn mới.
      { relevantPaths: [`/tin-nhan/${session.userId}`] }
    )
  );

  return inserted;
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
  revalidatePath('/tai-khoan');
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

/** Thu hồi 1 tin nhắn — RLS cho phép người gửi, người nhận, hoặc admin/HLV.
 * .select('image_url') sau delete để biết tin đó có kèm ảnh không, rồi dọn luôn ảnh đó khỏi Storage
 * (tránh ảnh "rác" nằm lại mãi sau khi tin nhắn đã bị xóa). */
export async function deleteDirectMessage(id: string, otherUserId: string) {
  const session = await getSessionProfile();
  if (!session) throw new Error('Vui lòng đăng nhập.');
  const supabase = createClient();
  const { data: deleted, error } = await supabase.from('direct_messages').delete().eq('id', id).select('image_url');
  if (error) throw new Error('Không thể xoá tin nhắn này.');
  await deleteMediaByPublicUrls((deleted || []).map((r) => r.image_url));
  revalidatePath(`/tin-nhan/${otherUserId}`);
  revalidatePath('/tai-khoan');
}

/** Xóa nhiều tin nhắn đã chọn trong 1 cuộc trò chuyện — dùng để dọn bớt hộp thư khi gần/đã đầy. */
export async function deleteManyDirectMessages(ids: string[], otherUserId: string) {
  const session = await getSessionProfile();
  if (!session) throw new Error('Vui lòng đăng nhập.');
  if (!ids.length) return;
  const supabase = createClient();
  const { data: deleted, error } = await supabase.from('direct_messages').delete().in('id', ids).select('image_url');
  if (error) throw new Error('Không thể xóa các tin nhắn đã chọn.');
  await deleteMediaByPublicUrls((deleted || []).map((r) => r.image_url));
  revalidatePath(`/tin-nhan/${otherUserId}`);
  revalidatePath('/tai-khoan');
}

/** "Xóa cuộc trò chuyện" kiểu Zalo/Messenger — dùng ở danh sách hộp thư (trang Tài khoản) để ẩn nhanh
 * 1 hoặc nhiều cuộc trò chuyện. CHỈ ẨN KHỎI MÀN HÌNH CỦA CHÍNH MÌNH — không xóa tin nhắn thật nào
 * trong database, nên người kia hoàn toàn không bị ảnh hưởng, vẫn thấy đầy đủ lịch sử như cũ. Nếu
 * người kia nhắn tiếp sau thời điểm này, cuộc trò chuyện sẽ tự hiện lại (chỉ với tin nhắn mới).
 * Lưu ý: KHÔNG giải phóng dung lượng hộp thư (tin nhắn vẫn còn, chỉ là ẩn đi) — muốn giải phóng
 * dung lượng thật sự thì dùng "Xóa tất cả tin nhắn" (khi hộp thư đầy) hoặc xóa từng tin đã gửi. */
export async function clearConversationsForMe(otherUserIds: string[]) {
  const session = await getSessionProfile();
  if (!session) throw new Error('Vui lòng đăng nhập.');
  const ids = Array.from(new Set(otherUserIds.filter(Boolean)));
  if (!ids.length) return;
  const supabase = createClient();
  const now = new Date().toISOString();

  // Đánh dấu luôn các tin chưa đọc từ (các) người này là đã đọc — tránh còn sót "còn N tin chưa đọc"
  // cho những tin đã bị ẩn khỏi màn hình (không ai nhìn thấy để mà "đọc" nữa).
  await supabase
    .from('direct_messages')
    .update({ read_at: now })
    .eq('recipient_id', session.userId)
    .in('sender_id', ids)
    .is('read_at', null);

  const { error } = await supabase.from('dm_clears').upsert(
    ids.map((otherId) => ({ user_id: session.userId, other_user_id: otherId, cleared_before: now, updated_at: now })),
    { onConflict: 'user_id,other_user_id' }
  );
  if (error) throw new Error('Không thể ẩn (các) cuộc trò chuyện đã chọn.');
  revalidatePath('/tai-khoan');
  ids.forEach((id) => revalidatePath(`/tin-nhan/${id}`));
}

/** Xóa sạch toàn bộ hộp thư (mọi cuộc trò chuyện) của chính mình — dùng khi hộp thư đã đầy. */
export async function clearAllDirectMessages() {
  const session = await getSessionProfile();
  if (!session) throw new Error('Vui lòng đăng nhập.');
  const supabase = createClient();
  const { data: deleted, error } = await supabase
    .from('direct_messages')
    .delete()
    .or(`sender_id.eq.${session.userId},recipient_id.eq.${session.userId}`)
    .select('image_url');
  if (error) throw new Error('Không thể xóa hộp thư.');
  await deleteMediaByPublicUrls((deleted || []).map((r) => r.image_url));
  revalidatePath('/tai-khoan');
}
