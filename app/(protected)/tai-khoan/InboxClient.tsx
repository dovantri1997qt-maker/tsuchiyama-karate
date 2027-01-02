'use client';

import { useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { DirectMessage, DmClear, PublicProfile } from '@/lib/types';
import { normalizeSearch } from '@/lib/format';
import { DM_MESSAGE_LIMIT } from '@/lib/dmLimit';
import { clearAllDirectMessages, clearConversationsForMe } from '../tin-nhan/actions';

const INBOX_INITIAL_PAGE_SIZE = 5;
const INBOX_MORE_PAGE_SIZE = 10;

const ROLE_LABEL: Record<string, string> = { admin: 'Admin', coach: 'HLV', member: 'Thành viên' };

function timeAgoVN(iso: string): string {
  const diffSec = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 45) return 'vừa xong';
  if (diffSec < 3600) return `${Math.round(diffSec / 60)} phút trước`;
  if (diffSec < 86400) return `${Math.round(diffSec / 3600)} giờ trước`;
  return `${Math.round(diffSec / 86400)} ngày trước`;
}

type Conversation = {
  otherId: string;
  lastMessage: DirectMessage;
  unreadCount: number;
};

export default function InboxClient({
  myUserId, messages, contacts, clears,
}: { myUserId: string; messages: DirectMessage[]; contacts: PublicProfile[]; clears: DmClear[] }) {
  const router = useRouter();
  const [showPicker, setShowPicker] = useState(false);
  const [pickerQuery, setPickerQuery] = useState('');
  const [pending, start] = useTransition();
  const [clearError, setClearError] = useState('');
  const [visibleCount, setVisibleCount] = useState(INBOX_INITIAL_PAGE_SIZE);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  function toggleSelectMode() {
    setSelectMode((v) => !v);
    setSelectedIds(new Set());
  }

  function toggleSelected(id: string) {
    setSelectedIds((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  const contactsById = useMemo(() => {
    const m = new Map<string, PublicProfile>();
    contacts.forEach((c) => m.set(c.id, c));
    return m;
  }, [contacts]);

  const clearedBeforeMap = useMemo(() => {
    const map = new Map<string, string>();
    clears.forEach((c) => map.set(c.other_user_id, c.cleared_before));
    return map;
  }, [clears]);

  // Tin đã bị CHÍNH MÌNH "xóa cuộc trò chuyện" (ẩn tới 1 mốc thời gian, kiểu Zalo/Messenger) thì bỏ
  // qua — KHÔNG TÍNH vào dung lượng hộp thư của mình nữa (dù bên kia chưa xóa, tin vẫn còn thật
  // trong database cho họ xem, nhưng không còn tính vào giới hạn của MÌNH). Nhờ vậy xóa cuộc trò
  // chuyện giúp dung lượng giảm ngay, không cần chờ bên kia đồng ý.
  const visibleMessages = useMemo(() => {
    return messages.filter((m) => {
      const otherId = m.sender_id === myUserId ? m.recipient_id : m.sender_id;
      const clearedBefore = clearedBeforeMap.get(otherId);
      return !(clearedBefore && m.created_at <= clearedBefore);
    });
  }, [messages, myUserId, clearedBeforeMap]);

  const usage = visibleMessages.length;
  const isFull = usage >= DM_MESSAGE_LIMIT;
  const usagePct = Math.min(100, Math.round((usage / DM_MESSAGE_LIMIT) * 100));

  const handleClearAll = () =>
    start(async () => {
      if (!confirm(`Xóa toàn bộ ${usage} tin nhắn trong hộp thư của bạn? Không thể hoàn tác.`)) return;
      setClearError('');
      try {
        await clearAllDirectMessages();
      } catch (e: any) {
        setClearError(e.message || 'Có lỗi xảy ra.');
      }
    });

  // messages đã sắp xếp mới nhất trước → tin đầu tiên gặp của mỗi "người kia" chính là tin mới nhất.
  const conversations = useMemo(() => {
    const map = new Map<string, Conversation>();
    for (const m of visibleMessages) {
      const otherId = m.sender_id === myUserId ? m.recipient_id : m.sender_id;
      const isUnreadToMe = m.recipient_id === myUserId && !m.read_at;
      const existing = map.get(otherId);
      if (!existing) {
        map.set(otherId, { otherId, lastMessage: m, unreadCount: isUnreadToMe ? 1 : 0 });
      } else if (isUnreadToMe) {
        existing.unreadCount += 1;
      }
    }
    return Array.from(map.values());
  }, [visibleMessages, myUserId]);

  const filteredContacts = useMemo(() => {
    const needle = normalizeSearch(pickerQuery).trim();
    const list = needle
      ? contacts.filter((c) => normalizeSearch(c.display_name || '').includes(needle))
      : contacts;
    return list;
  }, [contacts, pickerQuery]);

  const openThread = (id: string) => {
    setShowPicker(false);
    setPickerQuery('');
    router.push(`/tin-nhan/${id}`);
  };

  function toggleSelectAllConversations() {
    setSelectedIds((cur) =>
      cur.size === conversations.length ? new Set() : new Set(conversations.map((c) => c.otherId))
    );
  }

  const handleDeleteOne = (otherId: string, name: string) =>
    start(async () => {
      if (!confirm(`Xóa cuộc trò chuyện với ${name}? Cuộc trò chuyện sẽ biến mất khỏi hộp thư của bạn (${name} không bị ảnh hưởng gì, vẫn thấy đầy đủ như cũ).`)) return;
      setClearError('');
      try {
        await clearConversationsForMe([otherId]);
      } catch (e: any) {
        setClearError(e.message || 'Có lỗi xảy ra.');
      }
    });

  const handleDeleteSelected = () =>
    start(async () => {
      if (!selectedIds.size) return;
      if (!confirm(`Xóa ${selectedIds.size} cuộc trò chuyện đã chọn? Chỉ biến mất khỏi hộp thư của bạn, những người kia không bị ảnh hưởng gì.`)) return;
      setClearError('');
      try {
        await clearConversationsForMe(Array.from(selectedIds));
        setSelectedIds(new Set());
        setSelectMode(false);
      } catch (e: any) {
        setClearError(e.message || 'Có lỗi xảy ra.');
      }
    });

  const visibleConversations = conversations.slice(0, visibleCount);
  const hasMoreConversations = conversations.length > visibleCount;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2 className="font-bold">✉️ Tin nhắn</h2>
        <div className="flex items-center gap-2">
          {conversations.length > 0 && (
            <button type="button" className="btn btn-sm" onClick={toggleSelectMode}>
              {selectMode ? 'Hủy chọn' : 'Chọn nhiều'}
            </button>
          )}
          <div className="relative">
          <button type="button" className="btn btn-primary" onClick={() => setShowPicker((v) => !v)}>
            + Tin nhắn mới
          </button>
          {showPicker && (
            <div className="absolute z-10 top-full right-0 mt-1 w-64 max-h-80 overflow-y-auto bg-white border border-black/10 rounded-xl shadow-lg p-2 flex flex-col gap-1">
              <input
                autoFocus
                value={pickerQuery}
                onChange={(e) => setPickerQuery(e.target.value)}
                placeholder="Tìm tên…"
                className="w-full rounded-lg border border-black/15 px-2 py-1.5 text-sm mb-1"
              />
              {filteredContacts.length ? (
                filteredContacts.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => openThread(c.id)}
                    className="flex items-center justify-between gap-2 text-sm px-2 py-1.5 rounded-lg hover:bg-black/5 text-left"
                  >
                    <span className="font-semibold">{c.display_name || 'Thành viên'}</span>
                    <span className="text-xs text-ink/40">{c.role ? ROLE_LABEL[c.role] || c.role : ''}</span>
                  </button>
                ))
              ) : (
                <p className="text-xs text-ink/50 px-2 py-1.5">Không tìm thấy.</p>
              )}
            </div>
          )}
          </div>
        </div>
      </div>

      {selectMode && (
        <div className="flex items-center justify-between gap-2 bg-black/5 rounded-xl px-3 py-2 text-xs">
          <span>Đã chọn {selectedIds.size} cuộc trò chuyện</span>
          <div className="flex items-center gap-2">
            <button type="button" className="btn btn-sm" disabled={!conversations.length} onClick={toggleSelectAllConversations}>
              {selectedIds.size === conversations.length && conversations.length ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
            </button>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              disabled={pending || !selectedIds.size}
              onClick={handleDeleteSelected}
            >
              {pending ? 'Đang xóa…' : `Xóa đã chọn (${selectedIds.size})`}
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between text-xs text-ink/50">
          <span>Dung lượng hộp thư: {usage}/{DM_MESSAGE_LIMIT} tin nhắn</span>
          {isFull && <span className="text-danger font-semibold">Đã đầy</span>}
        </div>
        <div className="h-1.5 rounded-full bg-black/10 overflow-hidden">
          <div
            className={`h-full rounded-full ${isFull ? 'bg-danger' : usagePct > 80 ? 'bg-warn' : 'bg-navy'}`}
            style={{ width: `${usagePct}%` }}
          />
        </div>
      </div>

      {isFull && (
        <div className="card bg-dangerBg border border-danger/30 flex flex-col sm:flex-row sm:items-center gap-2 justify-between">
          <p className="text-sm text-danger">
            Hộp thư của bạn đã đầy ({DM_MESSAGE_LIMIT} tin nhắn). Cách nhanh nhất: xóa bớt cuộc trò chuyện ở danh sách bên dưới
            (giảm dung lượng ngay, không ảnh hưởng người kia) — hoặc xóa toàn bộ hộp thư ở nút bên cạnh trước khi gửi tiếp.
          </p>
          <button type="button" className="btn btn-danger flex-none" disabled={pending} onClick={handleClearAll}>
            {pending ? 'Đang xóa…' : '🗑️ Xóa tất cả tin nhắn'}
          </button>
        </div>
      )}
      {clearError && <p className="text-xs text-danger font-semibold">{clearError}</p>}

      <div className="flex flex-col gap-2">
        {visibleConversations.length ? (
          visibleConversations.map((c) => {
            const contact = contactsById.get(c.otherId);
            const name = contact?.display_name || 'Thành viên';
            const preview = c.lastMessage.content || (c.lastMessage.image_url ? '📷 Hình ảnh' : '');
            const mine = c.lastMessage.sender_id === myUserId;
            const isChecked = selectedIds.has(c.otherId);
            const row = (
              <>
                {selectMode && (
                  <input
                    type="checkbox"
                    className="flex-none"
                    checked={isChecked}
                    onChange={() => toggleSelected(c.otherId)}
                    onClick={(e) => e.stopPropagation()}
                  />
                )}
                <div className="w-11 h-11 rounded-full bg-black/5 flex items-center justify-center font-extrabold text-ink/40 flex-none">
                  {name[0] || '?'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm">{name}</span>
                    <span className="text-xs text-ink/40 flex-none">{timeAgoVN(c.lastMessage.created_at)}</span>
                  </div>
                  <p className={`text-sm truncate ${c.unreadCount ? 'font-semibold text-ink' : 'text-ink/60'}`}>
                    {mine && <span className="text-ink/40">Bạn: </span>}
                    {preview}
                  </p>
                </div>
                {c.unreadCount > 0 && (
                  <span className="badge badge-good flex-none">{c.unreadCount}</span>
                )}
                {!selectMode && (
                  <button
                    type="button"
                    title={`Xóa cuộc trò chuyện với ${name} (chỉ ẩn khỏi hộp thư của bạn)`}
                    className="flex-none text-danger opacity-60 hover:opacity-100 transition px-1"
                    disabled={pending}
                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleDeleteOne(c.otherId, name); }}
                  >
                    🗑️
                  </button>
                )}
              </>
            );
            // Tin chưa đọc: hộp đậm hơn 1 chút (nền + viền ngả màu navy nhẹ) để dễ nhận ra ngay trong
            // danh sách — tin đã đọc giữ nguyên như cũ (nền trắng bình thường).
            const unreadBoxClass = c.unreadCount > 0 ? 'bg-navy/[0.06] border-navy/25' : '';
            return selectMode ? (
              <div
                key={c.otherId}
                role="button"
                tabIndex={0}
                onClick={() => toggleSelected(c.otherId)}
                className={`card flex items-center gap-3 cursor-pointer transition ${unreadBoxClass} ${isChecked ? 'ring-2 ring-navy' : ''}`}
              >
                {row}
              </div>
            ) : (
              <Link
                key={c.otherId}
                href={`/tin-nhan/${c.otherId}`}
                className={`card flex items-center gap-3 hover:-translate-y-0.5 transition ${unreadBoxClass}`}
              >
                {row}
              </Link>
            );
          })
        ) : (
          <div className="card text-center text-ink/50">Chưa có cuộc trò chuyện nào. Bấm &quot;+ Tin nhắn mới&quot; để bắt đầu.</div>
        )}
        {hasMoreConversations && (
          <button
            type="button"
            className="btn btn-sm self-center"
            onClick={() => setVisibleCount((v) => v + INBOX_MORE_PAGE_SIZE)}
          >
            Xem thêm ({conversations.length - visibleCount} cuộc trò chuyện còn lại)
          </button>
        )}
      </div>
    </div>
  );
}
