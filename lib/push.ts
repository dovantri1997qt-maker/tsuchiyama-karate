import 'server-only';
import webpush from 'web-push';
import { createAdminClient } from '@/lib/supabase/admin';

// Cấu hình VAPID 1 lần cho cả server. Các biến môi trường này cần thêm ở Vercel
// (Settings → Environment Variables): NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT.
const PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
const PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY;
const SUBJECT = process.env.VAPID_SUBJECT || 'mailto:admin@tsuchiyama-karate.com';

let configured = false;
let configFailed = false;
function ensureConfigured() {
  if (configured) return true;
  if (configFailed) return false; // đã thử và lỗi 1 lần — không thử lại liên tục mỗi request.
  if (!PUBLIC_KEY || !PRIVATE_KEY) return false;
  try {
    webpush.setVapidDetails(SUBJECT, PUBLIC_KEY, PRIVATE_KEY);
    configured = true;
    return true;
  } catch {
    // Khóa VAPID sai định dạng (copy thiếu ký tự, dán nhầm...) — không để lỗi này làm sập
    // hành động chính (gửi tin nhắn, đăng bài). Chỉ coi như "chưa bật được thông báo".
    configFailed = true;
    return false;
  }
}

export type PushPayload = { title: string; body: string; url?: string };

/** Gửi 1 thông báo đẩy tới MỌI thiết bị đã đăng ký của 1 tài khoản.
 * Không bao giờ ném lỗi ra ngoài — nếu gửi thất bại (chưa cấu hình VAPID, hết hạn đăng ký...)
 * thì chỉ bỏ qua, không được làm hỏng hành động chính (gửi tin nhắn, đăng bài...). */
export async function sendPushToUser(userId: string, payload: PushPayload): Promise<void> {
  try {
    if (!ensureConfigured()) return;
    const admin = createAdminClient();
    const { data: subs } = await admin
      .from('push_subscriptions')
      .select('id, endpoint, p256dh, auth')
      .eq('user_id', userId);
    if (!subs || !subs.length) return;

    await Promise.all(
      subs.map(async (sub) => {
        try {
          await webpush.sendNotification(
            { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
            JSON.stringify(payload)
          );
        } catch (err: any) {
          // 404/410 = trình duyệt đã huỷ đăng ký (gỡ app, đổi máy...) — dọn luôn bản ghi cũ.
          if (err?.statusCode === 404 || err?.statusCode === 410) {
            await admin.from('push_subscriptions').delete().eq('id', sub.id);
          }
        }
      })
    );
  } catch {
    // best-effort: không để lỗi gửi thông báo ảnh hưởng hành động chính.
  }
}

/** Gửi thông báo tới NHIỀU tài khoản cùng lúc (ví dụ: mọi người khi có bài Bảng tin mới). */
export async function sendPushToUsers(userIds: string[], payload: PushPayload): Promise<void> {
  const unique = Array.from(new Set(userIds));
  await Promise.all(unique.map((id) => sendPushToUser(id, payload)));
}
