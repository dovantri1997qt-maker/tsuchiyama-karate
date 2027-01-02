'use server';

import { createClient } from '@/lib/supabase/server';
import { getSessionProfile } from '@/lib/auth';

type PushSubscriptionInput = {
  endpoint: string;
  keys: { p256dh: string; auth: string };
};

/** Lưu lại "đăng ký nhận thông báo" của thiết bị hiện tại cho tài khoản đang đăng nhập. */
export async function subscribePush(sub: PushSubscriptionInput) {
  const session = await getSessionProfile();
  if (!session) throw new Error('Vui lòng đăng nhập.');
  if (!sub?.endpoint || !sub?.keys?.p256dh || !sub?.keys?.auth) throw new Error('Dữ liệu đăng ký không hợp lệ.');

  const supabase = createClient();
  const { error } = await supabase.from('push_subscriptions').upsert(
    {
      user_id: session.userId,
      endpoint: sub.endpoint,
      p256dh: sub.keys.p256dh,
      auth: sub.keys.auth,
    },
    { onConflict: 'endpoint' }
  );
  if (error) throw new Error(error.message);
}

/** Huỷ đăng ký nhận thông báo của thiết bị hiện tại. */
export async function unsubscribePush(endpoint: string) {
  const session = await getSessionProfile();
  if (!session) return;
  const supabase = createClient();
  await supabase.from('push_subscriptions').delete().eq('endpoint', endpoint).eq('user_id', session.userId);
}

/** Tài khoản hiện tại đã bật thông báo trên ít nhất 1 thiết bị chưa — dùng để hiện trạng thái ban đầu. */
export async function hasAnyPushSubscription(): Promise<boolean> {
  const session = await getSessionProfile();
  if (!session) return false;
  const supabase = createClient();
  const { count } = await supabase
    .from('push_subscriptions')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', session.userId);
  return (count || 0) > 0;
}
