'use client';

import { useEffect, useState } from 'react';
import type { OnlineAccount } from '@/lib/types';
import { getOnlineAccounts } from '@/app/actions-presence';

const POLL_MS = 20_000;
const ROLE_LABEL: Record<string, string> = { admin: 'Admin', coach: 'HLV', member: 'Thành viên' };

/** Huy hiệu "🟢 N đang online" bấm vào hiện danh sách — dùng chung cho Chat và trang Quản trị tài khoản.
 * Không có realtime riêng — cứ vài giây hỏi lại 1 lần (giống Chat). */
export default function OnlineBadge({ initialOnlineAccounts }: { initialOnlineAccounts: OnlineAccount[] }) {
  const [onlineAccounts, setOnlineAccounts] = useState<OnlineAccount[]>(initialOnlineAccounts);
  const [showList, setShowList] = useState(false);

  useEffect(() => {
    let stopped = false;
    function poll() {
      getOnlineAccounts().then((list) => { if (!stopped) setOnlineAccounts(list); }).catch(() => {});
    }
    const id = setInterval(poll, POLL_MS);
    return () => { stopped = true; clearInterval(id); };
  }, []);

  return (
    <div className="relative">
      <button
        type="button"
        className="badge badge-good"
        onClick={() => setShowList((v) => !v)}
        title="Xem danh sách đang online"
      >
        🟢 {onlineAccounts.length} đang online
      </button>
      {showList && (
        <div className="absolute z-10 top-full left-0 mt-1 w-56 max-h-64 overflow-y-auto bg-white border border-black/10 rounded-xl shadow-lg p-2 flex flex-col gap-1">
          {onlineAccounts.length ? (
            onlineAccounts.map((a) => (
              <div key={a.user_id} className="flex items-center justify-between gap-2 text-xs px-1.5 py-1 rounded-lg hover:bg-black/5">
                <span className="font-semibold">{a.display_name || 'Thành viên'}</span>
                <span className="text-ink/40">{a.role ? ROLE_LABEL[a.role] || a.role : ''}</span>
              </div>
            ))
          ) : (
            <p className="text-xs text-ink/50 px-1.5 py-1">Không có ai đang online.</p>
          )}
        </div>
      )}
    </div>
  );
}
