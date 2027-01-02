'use client';

import { useEffect, useState } from 'react';
import { getUnreadDmCount } from '@/app/(protected)/tin-nhan/actions';

const POLL_MS = 20_000;

/** Cập nhật số hiển thị trên icon app ngoài màn hình chính (giống Zalo/Messenger) — chỉ có tác dụng
 * khi web đã được "Thêm vào màn hình chính" và mở dạng app; trình duyệt không hỗ trợ thì bỏ qua. */
function syncAppBadge(count: number) {
  try {
    if (count > 0 && 'setAppBadge' in navigator) (navigator as any).setAppBadge(count);
    else if (count <= 0 && 'clearAppBadge' in navigator) (navigator as any).clearAppBadge();
  } catch {
    // bỏ qua nếu trình duyệt không hỗ trợ Badging API.
  }
}

/** Chấm đỏ số tin nhắn riêng chưa đọc, cạnh link "Tin nhắn" trên menu. */
export default function DmUnreadBadge({ initialCount }: { initialCount: number }) {
  const [count, setCount] = useState(initialCount);

  useEffect(() => {
    syncAppBadge(count);
  }, [count]);

  useEffect(() => {
    let stopped = false;
    function poll() {
      getUnreadDmCount().then((c) => { if (!stopped) setCount(c); }).catch(() => {});
    }
    // Cũng kiểm tra ngay khi quay lại mở app (không phải chờ tới nhịp 20s kế tiếp) — để badge/chấm đỏ
    // biến mất nhanh sau khi đọc tin nhắn xong rồi quay lại trang này.
    function onVisible() {
      if (document.visibilityState === 'visible') poll();
    }
    const id = setInterval(poll, POLL_MS);
    document.addEventListener('visibilitychange', onVisible);
    return () => { stopped = true; clearInterval(id); document.removeEventListener('visibilitychange', onVisible); };
  }, []);

  if (!count) return null;
  return (
    <span className="ml-1 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-danger text-white text-[10px] font-bold">
      {count > 9 ? '9+' : count}
    </span>
  );
}
