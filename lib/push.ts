import 'server-only';
// Thư viện 'web-push' không có "default export" (chỉ export theo tên) — import kiểu mặc định
// (import webpush from 'web-push') type-check được ở máy nhưng khi Next.js đóng gói thật để chạy
// trên Vercel thì "webpush" sẽ bị undefined, gây lỗi "Cannot read properties of undefined
// (reading 'setVapidDetails')". Phải import theo kiểu "namespace" (* as) mới đúng và chạy được.
import * as webpush from 'web-push';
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
  } catch (err) {
    // Khóa VAPID sai định dạng (copy thiếu ký tự, dán nhầm...) — không để lỗi này làm sập
    // hành động chính (gửi tin nhắn, đăng bài). Chỉ coi như "chưa bật được thông báo".
    // Vẫn log ra để xem được trong Vercel → Deployments → Functions → Logs khi cần tìm nguyên nhân.
    console.error('[push] setVapidDetails thất bại — kiểm tra lại 3 biến môi trường VAPID ở Vercel:', err);
    configFailed = true;
    return false;
  }
}

export type PushPayload = { title: string; body: string; url?: string };

// Riêng cho việc gửi thông báo đẩy — cố ý NGẮN hơn mốc 2 phút ở app/actions-presence.ts (mốc đó
// dùng để hiện huy hiệu "đang online", không cần chính xác theo giây). Ở đây cần nhạy hơn: rời trang
// xong là phải sớm nhận được thông báo, nhưng vẫn phải đủ dư so với nhịp báo "còn mở trang" (20 giây)
// để không bị tính nhầm "đã rời đi" khi chỉ lỡ 1 nhịp do mạng chậm.
const ONLINE_WINDOW_MS = 45_000;

/** Tài khoản có đang mở ĐÚNG 1 trong các trang (path) này trong ~45 giây gần nhất không — dùng để chỉ
 * bỏ qua thông báo đẩy khi người đó đang thật sự nhìn thấy nội dung tương ứng ngay trên web (ví dụ:
 * đang mở đúng cuộc trò chuyện chứa tin nhắn mới), KHÔNG PHẢI hễ đang mở bất kỳ trang nào trên web là
 * bỏ qua — nếu họ đang ở 1 trang khác (Tài liệu, Thành viên...) thì vẫn cần nhận thông báo đẩy bình
 * thường, vì lúc đó họ không có cách nào khác để biết có tin nhắn mới. */
async function isViewingOneOf(userId: string, paths: string[]): Promise<boolean> {
  if (!paths.length) return false;
  try {
    const admin = createAdminClient();
    const cutoff = new Date(Date.now() - ONLINE_WINDOW_MS).toISOString();
    const { data } = await admin
      .from('presence')
      .select('session_id')
      .eq('user_id', userId)
      .in('path', paths)
      .gte('last_seen', cutoff)
      .limit(1);
    return !!(data && data.length);
  } catch {
    return false; // không chắc chắn được thì cứ gửi thông báo, an toàn hơn là im lặng bỏ qua.
  }
}

/** Tổng số tin nhắn riêng CHƯA ĐỌC của 1 tài khoản — gửi kèm mỗi thông báo đẩy để Service Worker cập
 * nhật số hiển thị trên icon app (giống Zalo/Messenger), kể cả khi không mở web (badge set được ngay
 * trong lúc xử lý push ở service worker, không cần trang web đang mở). */
async function getUnreadDmCountFor(userId: string): Promise<number> {
  try {
    const admin = createAdminClient();
    const { count } = await admin
      .from('direct_messages')
      .select('id', { count: 'exact', head: true })
      .eq('recipient_id', userId)
      .is('read_at', null);
    return count || 0;
  } catch {
    return 0; // không chắc chắn được thì thôi, không để lỗi đếm làm hỏng việc gửi thông báo chính.
  }
}

export type SendPushOptions = {
  /** Các đường dẫn (path) mà nếu người nhận đang MỞ ĐÚNG 1 trong số đó thì bỏ qua gửi thông báo đẩy,
   * vì nội dung đã/sẽ tự hiện ra ngay trên trang đó rồi (ví dụ: trang của đúng cuộc trò chuyện này).
   * Bỏ trống (mặc định) = luôn gửi, không bỏ qua — dùng cho nội dung không có cách nào tự hiện ra
   * ngay trên web (ví dụ: bài đăng Bảng tin, trang danh sách không tự cập nhật theo thời gian thực). */
  relevantPaths?: string[];
};

/** Gửi 1 thông báo đẩy tới MỌI thiết bị đã đăng ký của 1 tài khoản — bỏ qua CHỈ KHI người đó đang mở
 * đúng trang liên quan (xem relevantPaths), để tránh vừa thấy tin nhắn trên web vừa bị điện thoại rung
 * báo, nhưng vẫn báo bình thường nếu họ đang ở trang khác trên web. Không bao giờ ném lỗi ra ngoài —
 * nếu gửi thất bại (chưa cấu hình VAPID, hết hạn đăng ký...) thì chỉ bỏ qua, không được làm hỏng hành
 * động chính (gửi tin nhắn, đăng bài...). */
export async function sendPushToUser(userId: string, payload: PushPayload, options?: SendPushOptions): Promise<void> {
  try {
    if (!ensureConfigured()) {
      console.error('[push] Bỏ qua gửi thông báo — VAPID chưa cấu hình được (thiếu biến môi trường hoặc key sai định dạng).');
      return;
    }
    if (options?.relevantPaths?.length && (await isViewingOneOf(userId, options.relevantPaths))) return;
    const admin = createAdminClient();
    const { data: subs, error: fetchErr } = await admin
      .from('push_subscriptions')
      .select('id, endpoint, p256dh, auth')
      .eq('user_id', userId);
    if (fetchErr) {
      console.error('[push] Không đọc được push_subscriptions:', fetchErr.message);
      return;
    }
    if (!subs || !subs.length) return;

    const badgeCount = await getUnreadDmCountFor(userId);

    await Promise.all(
      subs.map(async (sub) => {
        try {
          await webpush.sendNotification(
            { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
            JSON.stringify({ ...payload, badgeCount })
          );
        } catch (err: any) {
          // 404/410 = trình duyệt đã huỷ đăng ký (gỡ app, đổi máy...) — dọn luôn bản ghi cũ.
          if (err?.statusCode === 404 || err?.statusCode === 410) {
            await admin.from('push_subscriptions').delete().eq('id', sub.id);
          } else {
            // Log đầy đủ để xem trong Vercel Logs — ví dụ 400 (VAPID/endpoint sai), 413 (payload quá lớn)...
            console.error(`[push] Gửi thất bại tới ${sub.endpoint.slice(0, 60)}… — status=${err?.statusCode}`, err?.body || err?.message || err);
          }
        }
      })
    );
  } catch (err) {
    // best-effort: không để lỗi gửi thông báo ảnh hưởng hành động chính — nhưng vẫn log lại.
    console.error('[push] Lỗi không mong đợi khi gửi thông báo đẩy:', err);
  }
}

/** Gửi thông báo tới NHIỀU tài khoản cùng lúc (ví dụ: mọi người khi có bài Bảng tin mới). */
export async function sendPushToUsers(userIds: string[], payload: PushPayload, options?: SendPushOptions): Promise<void> {
  const unique = Array.from(new Set(userIds));
  await Promise.all(unique.map((id) => sendPushToUser(id, payload, options)));
}
