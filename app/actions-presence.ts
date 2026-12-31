'use server';

import { createClient } from '@/lib/supabase/server';
import { getSessionProfile } from '@/lib/auth';
import type { OnlineAccount } from '@/lib/types';

// Cùng ngưỡng với mục "Đang hoạt động" ở trang Quản trị tài khoản.
const ONLINE_WINDOW_MS = 2 * 60_000;

/**
 * Ghi nhận "trình duyệt này vẫn đang mở trang web". Gọi định kỳ từ PresenceHeartbeat (mọi trang, kể cả
 * public/chưa đăng nhập). session_id do client tự sinh (lưu localStorage) — chỉ dùng để phân biệt các
 * tab/trình duyệt khác nhau, KHÔNG dùng để xác định danh tính: display_name/role luôn lấy lại từ phiên
 * đăng nhập thật trên server, client không thể giả mạo thành tài khoản khác.
 */
export async function heartbeat(sessionId: string, path: string) {
  if (!sessionId || typeof sessionId !== 'string' || sessionId.length > 100) return;
  const session = await getSessionProfile();
  const supabase = createClient();
  await supabase.from('presence').upsert(
    {
      session_id: sessionId,
      user_id: session?.userId || null,
      display_name: session?.profile.display_name || session?.profile.email || null,
      role: session?.profile.role || null,
      path: String(path || '').slice(0, 200),
      last_seen: new Date().toISOString(),
    },
    { onConflict: 'session_id' }
  );
}

/**
 * Danh sách tài khoản (không bao gồm khách ẩn danh) đang online trong 2 phút gần nhất — dùng để
 * hiện "N người đang online" trong phòng Chat. Mỗi tài khoản chỉ xuất hiện 1 lần dù mở nhiều tab.
 * Yêu cầu đã đăng nhập (RLS presence_select_authenticated_accounts chỉ cho role authenticated).
 */
export async function getOnlineAccounts(): Promise<OnlineAccount[]> {
  const session = await getSessionProfile();
  if (!session) return [];

  const supabase = createClient();
  const cutoff = new Date(Date.now() - ONLINE_WINDOW_MS).toISOString();
  const { data } = await supabase
    .from('presence')
    .select('user_id, display_name, role, last_seen')
    .not('user_id', 'is', null)
    .gte('last_seen', cutoff)
    .order('last_seen', { ascending: false });

  const byUser = new Map<string, OnlineAccount>();
  (data || []).forEach((r) => {
    if (!r.user_id || byUser.has(r.user_id)) return; // đã sắp xếp mới nhất trước — giữ lần đầu gặp.
    byUser.set(r.user_id, { user_id: r.user_id, display_name: r.display_name, role: r.role });
  });
  return Array.from(byUser.values());
}
