'use client';

import { useEffect, useState } from 'react';
import { getUnreadDmCount } from '@/app/(protected)/tin-nhan/actions';

const POLL_MS = 20_000;

/** Chấm đỏ số tin nhắn riêng chưa đọc, cạnh link "Tin nhắn" trên menu. */
export default function DmUnreadBadge({ initialCount }: { initialCount: number }) {
  const [count, setCount] = useState(initialCount);

  useEffect(() => {
    let stopped = false;
    function poll() {
      getUnreadDmCount().then((c) => { if (!stopped) setCount(c); }).catch(() => {});
    }
    const id = setInterval(poll, POLL_MS);
    return () => { stopped = true; clearInterval(id); };
  }, []);

  if (!count) return null;
  return (
    <span className="ml-1 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-danger text-white text-[10px] font-bold">
      {count > 9 ? '9+' : count}
    </span>
  );
}
