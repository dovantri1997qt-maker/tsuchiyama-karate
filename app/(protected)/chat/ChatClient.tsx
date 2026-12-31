'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { ChatMessage, OnlineAccount } from '@/lib/types';
import { getOnlineAccounts } from '@/app/actions-presence';
import { updateMyDisplayName, uploadChatImage } from './actions';

const ONLINE_POLL_MS = 20_000;
const ROLE_LABEL: Record<string, string> = { admin: 'Admin', coach: 'HLV', member: 'Thành viên' };

const MAX_DIM = 1280; // kích thước cạnh dài tối đa sau khi nén, đủ rõ để xem trên điện thoại/máy tính.
const TARGET_BYTES = 1.2 * 1024 * 1024; // mục tiêu dung lượng sau nén — đỡ tốn chỗ lưu trữ của web.

function fmtTime(s: string) {
  const d = new Date(s);
  const today = new Date();
  const sameDay = d.toDateString() === today.toDateString();
  return sameDay
    ? d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

// Nén ảnh ngay trên trình duyệt trước khi tải lên, để đỡ tốn dung lượng lưu trữ của web.
// Ảnh GIF động được giữ nguyên (nén lại sẽ làm mất hoạt ảnh), chỉ chặn nếu quá nặng.
async function compressImage(file: File): Promise<File> {
  if (file.type === 'image/gif') {
    if (file.size > 6 * 1024 * 1024) throw new Error('GIF quá lớn (tối đa 6MB).');
    return file;
  }
  const bitmap = await createImageBitmap(file);
  let { width, height } = bitmap;
  if (width > MAX_DIM || height > MAX_DIM) {
    const scale = MAX_DIM / Math.max(width, height);
    width = Math.round(width * scale);
    height = Math.round(height * scale);
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return file;
  ctx.drawImage(bitmap, 0, 0, width, height);

  let quality = 0.78;
  let blob: Blob | null = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
  while (blob && blob.size > TARGET_BYTES && quality > 0.35) {
    quality -= 0.15;
    blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
  }
  if (!blob) return file;
  return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' });
}

export default function ChatClient({
  initialMessages, currentUserId, currentDisplayName, currentRawNickname, currentEmail, isStaff, initialOnlineAccounts,
}: {
  initialMessages: ChatMessage[];
  currentUserId: string;
  currentDisplayName: string;
  currentRawNickname: string;
  currentEmail: string;
  isStaff: boolean;
  initialOnlineAccounts: OnlineAccount[];
}) {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [online, setOnline] = useState(true);
  const [onlineAccounts, setOnlineAccounts] = useState<OnlineAccount[]>(initialOnlineAccounts);
  const [showOnlineList, setShowOnlineList] = useState(false);

  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busyAction, setBusyAction] = useState(false);

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<ChatMessage[] | null>(null);

  const [displayName, setDisplayName] = useState(currentDisplayName);
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(currentRawNickname);
  const [nameSaving, setNameSaving] = useState(false);

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const bottomRef = useRef<HTMLDivElement>(null);
  const supabase = useMemo(() => createClient(), []);

  // Theo dõi tin nhắn mới / cập nhật (ghim) / xoá gần như ngay lập tức bằng Supabase Realtime.
  useEffect(() => {
    const channel = supabase
      .channel('chat-messages')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages' }, (payload) => {
        const row = payload.new as ChatMessage;
        setMessages((prev) => (prev.some((m) => m.id === row.id) ? prev : [...prev, row]));
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'chat_messages' }, (payload) => {
        const row = payload.new as ChatMessage;
        setMessages((prev) => prev.map((m) => (m.id === row.id ? row : m)));
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'chat_messages' }, (payload) => {
        const old = payload.old as { id: string };
        setMessages((prev) => prev.filter((m) => m.id !== old.id));
        setSelected((prev) => {
          if (!prev.has(old.id)) return prev;
          const next = new Set(prev);
          next.delete(old.id);
          return next;
        });
      })
      .subscribe((status) => setOnline(status === 'SUBSCRIBED'));

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase]);

  useEffect(() => {
    if (!searchResults) bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, searchResults]);

  // Danh sách "đang online" không có realtime riêng — cứ vài giây hỏi lại 1 lần.
  useEffect(() => {
    let stopped = false;
    function poll() {
      getOnlineAccounts().then((list) => { if (!stopped) setOnlineAccounts(list); }).catch(() => {});
    }
    const id = setInterval(poll, ONLINE_POLL_MS);
    return () => { stopped = true; clearInterval(id); };
  }, []);

  function pickImage(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (!f.type.startsWith('image/')) {
      setError('Vui lòng chọn một tệp ảnh.');
      return;
    }
    setError('');
    setImageFile(f);
    setImagePreview(URL.createObjectURL(f));
  }

  function clearImage() {
    setImageFile(null);
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImagePreview('');
  }

  async function send() {
    const content = text.trim();
    if (!content && !imageFile) return;
    if (sending || uploadingImage) return;
    setSending(true);
    setError('');

    let image_url: string | null = null;
    if (imageFile) {
      setUploadingImage(true);
      try {
        const compressed = await compressImage(imageFile);
        const fd = new FormData();
        fd.append('image', compressed);
        image_url = await uploadChatImage(fd);
      } catch (e) {
        setUploadingImage(false);
        setSending(false);
        setError(e instanceof Error ? e.message : 'Gửi ảnh thất bại, thử lại nhé.');
        return;
      }
      setUploadingImage(false);
    }

    const { error: insertError } = await supabase.from('chat_messages').insert({
      sender_id: currentUserId,
      sender_name: displayName,
      content,
      image_url,
    });
    setSending(false);
    if (insertError) {
      setError('Gửi tin nhắn thất bại, thử lại nhé.');
      return;
    }
    setText('');
    clearImage();
  }

  async function saveName() {
    setNameSaving(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('display_name', nameInput);
      const saved = await updateMyDisplayName(fd);
      setDisplayName(saved || currentEmail || 'Thành viên');
      setNameInput(saved);
      setEditingName(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Đổi biệt danh thất bại, thử lại nhé.');
    }
    setNameSaving(false);
  }

  function canDelete(m: ChatMessage) {
    return isStaff || m.sender_id === currentUserId;
  }

  function toggleSelected(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function exitSelectMode() {
    setSelectMode(false);
    setSelected(new Set());
  }

  async function deleteSelected() {
    if (selected.size === 0) return;
    if (!confirm(`Xoá ${selected.size} tin nhắn đã chọn? Không thể hoàn tác.`)) return;
    setBusyAction(true);
    setError('');
    const ids = Array.from(selected);
    const { error: delError } = await supabase.from('chat_messages').delete().in('id', ids);
    setBusyAction(false);
    if (delError) {
      setError('Xoá tin nhắn đã chọn thất bại, thử lại nhé.');
      return;
    }
    setMessages((prev) => prev.filter((m) => !selected.has(m.id)));
    setSelected(new Set());
  }

  async function deleteAll() {
    if (!confirm('Xoá TOÀN BỘ tin nhắn trong phòng chat chung? Không thể hoàn tác.')) return;
    setBusyAction(true);
    setError('');
    const { error: delError } = await supabase.from('chat_messages').delete().not('id', 'is', null);
    setBusyAction(false);
    if (delError) {
      setError('Xoá toàn bộ tin nhắn thất bại, thử lại nhé.');
      return;
    }
    setMessages([]);
    setSelected(new Set());
    exitSelectMode();
  }

  async function togglePin(m: ChatMessage) {
    setError('');
    const { error: pinError } = await supabase.from('chat_messages').update({ pinned: !m.pinned }).eq('id', m.id);
    if (pinError) {
      setError('Thao tác ghim thất bại, thử lại nhé.');
      return;
    }
    setMessages((prev) => prev.map((x) => (x.id === m.id ? { ...x, pinned: !m.pinned } : x)));
  }

  async function runSearch() {
    const q = searchQuery.trim();
    if (!q) { setSearchResults(null); return; }
    setSearching(true);
    setError('');
    const { data, error: searchError } = await supabase
      .from('chat_messages')
      .select('*')
      .or(`content.ilike.%${q}%,sender_name.ilike.%${q}%`)
      .order('created_at', { ascending: false })
      .limit(100);
    setSearching(false);
    if (searchError) {
      setError('Tìm kiếm thất bại, thử lại nhé.');
      return;
    }
    setSearchResults((data as ChatMessage[]) || []);
  }

  function closeSearch() {
    setSearchOpen(false);
    setSearchQuery('');
    setSearchResults(null);
  }

  const pinnedMessages = useMemo(
    () => messages.filter((m) => m.pinned).sort((a, b) => a.created_at.localeCompare(b.created_at)),
    [messages]
  );

  function MessageBubble({ m, inSearch }: { m: ChatMessage; inSearch?: boolean }) {
    const mine = m.sender_id === currentUserId;
    const checked = selected.has(m.id);
    return (
      <div className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
        <span className="text-xs font-semibold text-ink/50 px-1">
          {m.sender_name}
          {m.pinned && ' · 📌'}
        </span>
        <div className={`flex items-end gap-1.5 ${mine ? 'flex-row-reverse' : ''}`}>
          {selectMode && !inSearch && canDelete(m) && (
            <input
              type="checkbox"
              className="mb-1.5 flex-none h-4 w-4"
              checked={checked}
              onChange={() => toggleSelected(m.id)}
            />
          )}
          <div className={`flex flex-col gap-1 max-w-[75vw] sm:max-w-[60%] ${mine ? 'items-end' : 'items-start'}`}>
            {m.image_url && (
              <a href={m.image_url} target="_blank" rel="noopener noreferrer">
                {/* ảnh đã nén nhỏ gọn ở phía trình duyệt trước khi tải lên */}
                <img
                  src={m.image_url}
                  alt="Ảnh gửi trong chat"
                  className="max-w-[220px] max-h-[220px] rounded-2xl object-cover border border-black/10"
                />
              </a>
            )}
            {m.content && (
              <div
                className={`rounded-2xl px-3.5 py-2 text-sm whitespace-pre-wrap break-words
                  ${mine ? 'bg-navy text-white rounded-br-sm' : 'bg-black/5 text-ink rounded-bl-sm'}`}
              >
                {m.content}
              </div>
            )}
          </div>
          {isStaff && !inSearch && (
            <button
              type="button"
              title={m.pinned ? 'Bỏ ghim' : 'Ghim tin nhắn'}
              className="flex-none text-sm opacity-40 hover:opacity-100"
              onClick={() => togglePin(m)}
            >
              📌
            </button>
          )}
        </div>
        <span className="text-[11px] text-ink/35 px-1 mt-0.5">{fmtTime(m.created_at)}</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 h-[calc(100vh-180px)] min-h-[420px]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h1 className="font-extrabold text-lg">Phòng chat chung</h1>
          <button type="button" className="btn btn-sm" onClick={() => setEditingName((v) => !v)}>
            ✏️ Biệt danh
          </button>
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          <div className="relative">
            <button
              type="button"
              className="badge badge-good"
              onClick={() => setShowOnlineList((v) => !v)}
              title="Xem danh sách đang online"
            >
              🟢 {onlineAccounts.length} đang online
            </button>
            {showOnlineList && (
              <div className="absolute z-10 top-full left-0 mt-1 w-56 max-h-64 overflow-y-auto bg-white border border-black/10 rounded-xl shadow-lg p-2 flex flex-col gap-1">
                {onlineAccounts.length ? (
                  onlineAccounts.map((a) => (
                    <div key={a.user_id} className="flex items-center justify-between gap-2 text-xs px-1.5 py-1 rounded-lg hover:bg-black/5">
                      <span className="font-semibold">{a.display_name || 'Thành viên'}</span>
                      <span className="text-ink/40">{a.role ? ROLE_LABEL[a.role] || a.role : ''}</span>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-ink/50 px-1.5 py-1">Không có ai khác đang online.</p>
                )}
              </div>
            )}
          </div>
          <span className={`badge ${online ? 'badge-info' : 'badge-muted'}`}>
            {online ? '● Đang kết nối' : '○ Đang kết nối lại…'}
          </span>
          <button
            type="button"
            className={`btn btn-sm ${searchOpen ? 'btn-primary' : ''}`}
            onClick={() => (searchOpen ? closeSearch() : setSearchOpen(true))}
          >
            🔍 Tìm kiếm
          </button>
          {!selectMode ? (
            <button type="button" className="btn btn-sm" onClick={() => setSelectMode(true)}>
              ✓ Chọn
            </button>
          ) : (
            <button type="button" className="btn btn-sm" onClick={exitSelectMode}>
              Hủy chọn
            </button>
          )}
          {isStaff && (
            <button type="button" className="btn btn-sm btn-danger" disabled={busyAction} onClick={deleteAll}>
              🗑️ Xóa toàn bộ
            </button>
          )}
        </div>
      </div>

      {editingName && (
        <div className="flex items-center gap-2 bg-black/5 rounded-xl px-3 py-2">
          <input
            className="flex-1 rounded-lg border border-black/15 px-3 py-1.5 text-sm bg-white"
            placeholder="Biệt danh hiển thị trong chat (để trống = dùng email)"
            value={nameInput}
            maxLength={30}
            onChange={(e) => setNameInput(e.target.value)}
          />
          <button type="button" className="btn btn-sm btn-primary" disabled={nameSaving} onClick={saveName}>
            {nameSaving ? 'Đang lưu…' : 'Lưu'}
          </button>
          <button type="button" className="btn btn-sm" onClick={() => { setEditingName(false); setNameInput(currentRawNickname); }}>
            Hủy
          </button>
        </div>
      )}

      {searchOpen && (
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); runSearch(); }}>
          <input
            className="flex-1 rounded-xl border border-black/15 px-3 py-2 text-sm"
            placeholder="Tìm theo nội dung hoặc tên người gửi…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            autoFocus
          />
          <button type="submit" className="btn btn-primary flex-none" disabled={searching}>
            {searching ? 'Đang tìm…' : 'Tìm'}
          </button>
          <button type="button" className="btn flex-none" onClick={closeSearch}>Đóng</button>
        </form>
      )}

      {selectMode && (
        <div className="flex items-center justify-between gap-2 text-sm bg-black/5 rounded-xl px-3 py-2">
          <span>Đã chọn {selected.size} tin nhắn</span>
          <button
            type="button"
            className="btn btn-sm btn-danger"
            disabled={selected.size === 0 || busyAction}
            onClick={deleteSelected}
          >
            Xóa đã chọn
          </button>
        </div>
      )}

      {!searchResults && pinnedMessages.length > 0 && (
        <div className="flex flex-col gap-1.5 bg-warnBg rounded-xl px-3 py-2">
          <span className="text-xs font-bold text-warn">📌 Tin nhắn đã ghim</span>
          {pinnedMessages.map((m) => (
            <div key={m.id} className="flex items-start justify-between gap-2 text-sm">
              <span><b className="font-semibold">{m.sender_name}:</b> {m.content || '[Hình ảnh]'}</span>
              {isStaff && (
                <button type="button" className="text-xs text-ink/50 hover:text-ink flex-none" onClick={() => togglePin(m)}>
                  Bỏ ghim
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="card flex-1 overflow-y-auto flex flex-col gap-2.5 p-4">
        {searchResults && (
          <div className="flex items-center justify-between text-xs text-ink/50 pb-1 mb-1 border-b border-black/10">
            <span>Kết quả tìm kiếm cho &quot;{searchQuery}&quot; ({searchResults.length})</span>
            <button type="button" className="font-semibold text-navy" onClick={closeSearch}>← Quay lại</button>
          </div>
        )}
        {(searchResults ?? messages).length === 0 && (
          <p className="text-ink/40 text-sm m-auto">
            {searchResults ? 'Không tìm thấy tin nhắn nào.' : 'Chưa có tin nhắn nào. Hãy là người đầu tiên bắt chuyện!'}
          </p>
        )}
        {searchResults
          ? searchResults.slice().reverse().map((m) => <MessageBubble key={m.id} m={m} inSearch />)
          : messages.map((m) => <MessageBubble key={m.id} m={m} />)}
        <div ref={bottomRef} />
      </div>

      {error && <p className="text-sm text-danger">{error}</p>}

      {imagePreview && (
        <div className="flex items-center gap-2 bg-black/5 rounded-xl px-3 py-2 no-print">
          <img src={imagePreview} alt="Ảnh sắp gửi" className="w-14 h-14 object-cover rounded-lg border border-black/10" />
          <span className="text-xs text-ink/50 flex-1">Ảnh đã chọn — sẽ được nén trước khi gửi</span>
          <button type="button" className="btn btn-sm" onClick={clearImage}>Bỏ ảnh</button>
        </div>
      )}

      <form
        className="flex gap-2 no-print"
        onSubmit={(e) => { e.preventDefault(); send(); }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={pickImage}
        />
        <button
          type="button"
          className="btn flex-none"
          title="Gửi ảnh / meme"
          onClick={() => fileInputRef.current?.click()}
        >
          🖼️
        </button>
        <textarea
          className="flex-1 rounded-xl border border-black/15 px-3 py-2 text-sm resize-none"
          rows={1}
          placeholder="Nhập tin nhắn…"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
        />
        <button
          type="submit"
          className="btn btn-primary flex-none"
          disabled={sending || uploadingImage || (!text.trim() && !imageFile)}
        >
          {uploadingImage ? 'Đang nén ảnh…' : sending ? 'Đang gửi…' : 'Gửi'}
        </button>
      </form>
    </div>
  );
}
