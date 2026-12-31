'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { heartbeat } from '@/app/actions-presence';

const INTERVAL_MS = 20_000; // nhịp mỗi 20s — ngưỡng "đang hoạt động" ở trang admin là 2 phút, đủ dư để chịu vài lần lỡ nhịp.
const STORAGE_KEY = 'tk_session_id';

function getSessionId(): string {
  try {
    let id = localStorage.getItem(STORAGE_KEY);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(STORAGE_KEY, id);
    }
    return id;
  } catch {
    // localStorage có thể bị chặn (chế độ riêng tư) — vẫn hoạt động, chỉ là mỗi lần tải lại trang sẽ tính 1 phiên mới.
    return crypto.randomUUID();
  }
}

/** Gắn ở layout gốc (mọi trang, kể cả chưa đăng nhập) để ghi nhận "đang mở trang" cho mục Quản trị xem online. */
export default function PresenceHeartbeat() {
  const pathname = usePathname();

  useEffect(() => {
    const sessionId = getSessionId();
    let stopped = false;

    function ping() {
      if (stopped || document.visibilityState === 'hidden') return;
      heartbeat(sessionId, pathname || '/').catch(() => {});
    }

    ping();
    const id = setInterval(ping, INTERVAL_MS);
    document.addEventListener('visibilitychange', ping);
    return () => {
      stopped = true;
      clearInterval(id);
      document.removeEventListener('visibilitychange', ping);
    };
  }, [pathname]);

  return null;
}
