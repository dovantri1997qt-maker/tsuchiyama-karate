'use server';

import { createClient } from '@/lib/supabase/server';
import { getSessionProfile } from '@/lib/auth';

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
