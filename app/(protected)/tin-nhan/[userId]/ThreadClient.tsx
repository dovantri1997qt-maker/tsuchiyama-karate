'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { DirectMessage, PublicProfile } from '@/lib/types';
import { compressImage } from '@/lib/imageCompress';
import { sendDirectMessage, markThreadRead, deleteDirectMessage, deleteManyDirectMessages } from '../actions';
import { DM_OLDER_PAGE_SIZE } from '@/lib/dmLimit';

const ROLE_LABEL: Record<string, string> = { admin: 'Admin', coach: 'HLV', member: 'Thành viên' };

function fmtTime(s: string) {
  const d = new Date(s);
  const today = new Date();
  const sameDay = d.toDateString() === today.toDateString();
  return sameDay
    ? d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

/** 1 cuộc trò chuyện riêng với "other" — tin nhắn hiển thị theo thời gian thực. */
export default function ThreadClient({
  myUserId, other, initialMessages, initialHasMoreOlder, clearedBefore,
}: {
  myUserId: string;
  other: PublicProfile;
  initialMessages: DirectMessage[];
  initialHasMoreOlder: boolean;
  /** Mốc mình đã tự "xóa cuộc trò chuyện" này (nếu có) — không tải lại tin nhắn từ trước mốc này nữa,
   * dù bấm "Tải thêm tin cũ hơn" (giống Zalo/Messenger: cuộc trò chuyện đã xóa thì không mở lại được
   * phần lịch sử cũ, chỉ tiếp tục từ tin nhắn mới). */
  clearedBefore: string | null;
}) {
  const [messages, setMessages] = useState<DirectMessage[]>(initialMessages);
  const [text, setText] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [compressing, setCompressing] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState('');
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [hasMoreOlder, setHasMoreOlder] = useState(initialHasMoreOlder);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const messagesRef = useRef<DirectMessage[]>(initialMessages);
  // Khi tải thêm tin CŨ hơn (chèn vào đầu danh sách), không được tự cuộn xuống cuối như khi có
  // tin MỚI — cờ này báo cho effect cuộn bên dưới biết để bỏ qua đúng 1 lần.
  const skipAutoScrollRef = useRef(false);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    if (skipAutoScrollRef.current) {
      skipAutoScrollRef.current = false;
      return;
    }
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  // Tải thêm 1 trang tin nhắn CŨ hơn (trước tin cũ nhất đang hiển thị), giữ nguyên vị trí cuộn
  // hiện tại (không để trang tự nhảy lên đầu hay về cuối sau khi chèn thêm tin cũ vào trên).
  async function loadOlder() {
    if (loadingOlder || !hasMoreOlder || !messages.length) return;
    setLoadingOlder(true);
    try {
      const supabase = createClient();
      const oldest = messages[0];
      let q = supabase
        .from('direct_messages')
        .select('*')
        .or(
          `and(sender_id.eq.${myUserId},recipient_id.eq.${other.id}),and(sender_id.eq.${other.id},recipient_id.eq.${myUserId})`
        )
        .lt('created_at', oldest.created_at)
        .order('created_at', { ascending: false })
        .limit(DM_OLDER_PAGE_SIZE);
      if (clearedBefore) q = q.gt('created_at', clearedBefore);
      const { data, error: loadErr } = await q;
      if (loadErr) throw new Error(loadErr.message);
      const older = ((data as DirectMessage[]) || []).slice().reverse();
      setHasMoreOlder(older.length === DM_OLDER_PAGE_SIZE);
      if (older.length) {
        const el = listRef.current;
        const prevScrollHeight = el?.scrollHeight || 0;
        skipAutoScrollRef.current = true;
        setMessages((cur) => [...older, ...cur]);
        requestAnimationFrame(() => {
          if (el) el.scrollTop = el.scrollHeight - prevScrollHeight;
        });
      }
    } catch (e: any) {
      setError(e.message || 'Không tải được tin nhắn cũ hơn, thử lại nhé.');
    } finally {
      setLoadingOlder(false);
    }
  }

  useEffect(() => {
    const supabase = createClient();
    // Không lọc theo cột ở server (Realtime filter chỉ so được 1 cột) — nhưng RLS đã đảm bảo mình
    // chỉ nhận được sự kiện của tin nhắn mà mình là người gửi/nhận, nên lọc tiếp ở client là đủ an toàn.
    const channel = supabase
      .channel(`dm-${[myUserId, other.id].sort().join('-')}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'direct_messages' }, (payload) => {
        const row = payload.new as DirectMessage;
        const belongsHere =
          (row.sender_id === myUserId && row.recipient_id === other.id) ||
          (row.sender_id === other.id && row.recipient_id === myUserId);
        if (!belongsHere) return;
        setMessages((cur) => (cur.some((m) => m.id === row.id) ? cur : [...cur, row]));
        if (row.sender_id === other.id) markThreadRead(other.id).catch(() => {});
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'direct_messages' }, (payload) => {
        const row = payload.old as { id: string };
        setMessages((cur) => cur.filter((m) => m.id !== row.id));
        setSelected((cur) => {
          if (!cur.has(row.id)) return cur;
          const next = new Set(cur);
          next.delete(row.id);
          return next;
        });
      })
      // Bắt sự kiện UPDATE (chủ yếu là read_at khi đối phương mở cuộc trò chuyện và đánh dấu đã đọc)
      // để trạng thái "Đã xem" cập nhật ngay, không cần đợi vòng poll dự phòng bên dưới.
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'direct_messages' }, (payload) => {
        const row = payload.new as DirectMessage;
        const belongsHere =
          (row.sender_id === myUserId && row.recipient_id === other.id) ||
          (row.sender_id === other.id && row.recipient_id === myUserId);
        if (!belongsHere) return;
        setMessages((cur) => cur.map((m) => (m.id === row.id ? { ...m, ...row } : m)));
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [myUserId, other.id]);

  // Lớp "dự phòng" — cứ vài giây tự kiểm tra có tin nhắn mới chưa, phòng khi kênh realtime ở trên
  // bị trục trặc (mạng, trình duyệt...). Nhờ vậy tin nhắn mới luôn hiện ra trong vài giây, không cần
  // bấm tải lại trang nữa.
  useEffect(() => {
    const supabase = createClient();
    let stopped = false;
    async function poll() {
      if (stopped || document.visibilityState === 'hidden') return;
      const last = messagesRef.current[messagesRef.current.length - 1];
      const sinceIso = last?.created_at || new Date(0).toISOString();
      const { data } = await supabase
        .from('direct_messages')
        .select('*')
        .or(
          `and(sender_id.eq.${myUserId},recipient_id.eq.${other.id}),and(sender_id.eq.${other.id},recipient_id.eq.${myUserId})`
        )
        .gt('created_at', sinceIso)
        .order('created_at', { ascending: true });
      if (!stopped && data && data.length) {
        setMessages((cur) => {
          const ids = new Set(cur.map((m) => m.id));
          const fresh = (data as DirectMessage[]).filter((m) => !ids.has(m.id));
          return fresh.length ? [...cur, ...fresh] : cur;
        });
        if (data.some((m: any) => m.sender_id === other.id)) markThreadRead(other.id).catch(() => {});
      }
      // Lớp dự phòng cho trạng thái "Đã xem": nếu kênh Realtime (UPDATE) bị lỡ vì lý do gì đó, vẫn
      // tự cập nhật read_at của tin nhắn cuối cùng mình gửi sau vài giây nhờ vòng poll này.
      const lastMine = messagesRef.current[messagesRef.current.length - 1];
      if (!stopped && lastMine && lastMine.sender_id === myUserId && !lastMine.read_at) {
        const { data: fresh } = await supabase
          .from('direct_messages')
          .select('read_at')
          .eq('id', lastMine.id)
          .maybeSingle();
        if (!stopped && fresh?.read_at) {
          setMessages((cur) =>
            cur.map((m) => (m.id === lastMine.id ? { ...m, read_at: fresh.read_at } : m))
          );
        }
      }
    }
    const id = setInterval(poll, 4000);
    return () => { stopped = true; clearInterval(id); };
  }, [myUserId, other.id]);

  async function handleFile(f: File) {
    setError('');
    setCompressing(true);
    try {
      const compressed = await compressImage(f);
      setImageFile(compressed);
      setPreview(URL.createObjectURL(compressed));
    } catch (e: any) {
      setError(e.message || 'Không thể xử lý ảnh.');
    } finally {
      setCompressing(false);
    }
  }

  function clearImage() {
    setImageFile(null);
    setPreview('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  const submit = () =>
    start(async () => {
      setError('');
      const content = text.trim();
      if (!content && !imageFile) return;
      try {
        const fd = new FormData();
        fd.set('content', content);
        if (imageFile) fd.set('image', imageFile);
        const sent = await sendDirectMessage(other.id, fd);
        // Hiện ngay tin nhắn vừa gửi — không chờ kênh Realtime báo về (có thể chậm/không ổn định).
        // Nếu Realtime vẫn báo về sau đó, điều kiện "đã có id này chưa" ở trên sẽ tự bỏ qua, tránh trùng.
        if (sent) {
          setMessages((cur) => (cur.some((m) => m.id === sent.id) ? cur : [...cur, sent as DirectMessage]));
        }
        setText('');
        clearImage();
      } catch (e: any) {
        setError(e.message || 'Có lỗi xảy ra.');
      }
    });

  const removeMessage = (id: string) =>
    start(async () => {
      if (!confirm('Thu hồi tin nhắn này?')) return;
      try { await deleteDirectMessage(id, other.id); } catch (e: any) { alert(e.message); }
    });

  function toggleSelectMode() {
    setSelectMode((v) => !v);
    setSelected(new Set());
  }

  function toggleSelected(id: string) {
    setSelected((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  // Chỉ được chọn/xóa tin nhắn CỦA MÌNH — không bao giờ động tới tin nhắn của đối phương.
  const myMessageIds = messages.filter((m) => m.sender_id === myUserId).map((m) => m.id);

  function toggleSelectAllMine() {
    setSelected((cur) => (cur.size === myMessageIds.length ? new Set() : new Set(myMessageIds)));
  }

  const deleteSelected = () =>
    start(async () => {
      if (!selected.size) return;
      if (!confirm(`Xóa ${selected.size} tin nhắn đã chọn? Không thể hoàn tác.`)) return;
      try {
        await deleteManyDirectMessages(Array.from(selected), other.id);
        setSelected(new Set());
        setSelectMode(false);
      } catch (e: any) {
        setError(e.message || 'Có lỗi xảy ra.');
      }
    });

  return (
    <div className="flex flex-col gap-3 h-[calc(100vh-180px)] min-h-[420px]">
      <div className="flex items-center gap-2">
        <div className="w-9 h-9 rounded-full bg-black/5 flex items-center justify-center font-extrabold text-ink/40 flex-none">
          {other.display_name?.[0] || '?'}
        </div>
        <div className="flex-1 min-w-0">
          <h1 className="font-extrabold text-sm leading-tight">{other.display_name || 'Thành viên'}</h1>
          <span className="text-xs text-ink/40">{other.role ? ROLE_LABEL[other.role] || other.role : ''}</span>
        </div>
        <button type="button" className="btn btn-sm flex-none" onClick={toggleSelectMode}>
          {selectMode ? 'Hủy chọn' : 'Chọn nhiều'}
        </button>
      </div>

      {selectMode && (
        <div className="flex items-center justify-between gap-2 bg-black/5 rounded-xl px-3 py-2 text-xs">
          <span>Đã chọn {selected.size} tin nhắn (chỉ tin của bạn)</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="btn btn-sm"
              disabled={!myMessageIds.length}
              onClick={toggleSelectAllMine}
            >
              {selected.size === myMessageIds.length && myMessageIds.length ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
            </button>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              disabled={pending || !selected.size}
              onClick={deleteSelected}
            >
              Xóa đã chọn ({selected.size})
            </button>
          </div>
        </div>
      )}

      <div ref={listRef} className="card flex-1 overflow-y-auto flex flex-col gap-2">
        {hasMoreOlder && (
          <button
            type="button"
            className="btn btn-sm self-center"
            disabled={loadingOlder}
            onClick={loadOlder}
          >
            {loadingOlder ? 'Đang tải…' : 'Tải thêm tin cũ hơn'}
          </button>
        )}
        {messages.length ? (
          messages.map((m, idx) => {
            const mine = m.sender_id === myUserId;
            const isChecked = selected.has(m.id);
            // Trạng thái kiểu Messenger — chỉ hiện ở tin nhắn CUỐI CÙNG của mình trong cả cuộc trò
            // chuyện (không lặp lại ở từng tin, tránh rối mắt): "Đã gửi" khi đối phương chưa đọc,
            // "Đã xem lúc ..." kèm giờ khi đối phương đã đọc tới tin này.
            const isLastMine = mine && idx === messages.length - 1;
            return (
              <div key={m.id} className={`flex items-start gap-2 ${mine ? 'justify-end' : 'justify-start'}`}>
                {selectMode && mine && (
                  <input
                    type="checkbox"
                    className="mt-3"
                    checked={isChecked}
                    onChange={() => toggleSelected(m.id)}
                  />
                )}
                <div className={`group max-w-[75%] flex flex-col gap-1 ${mine ? 'items-end' : 'items-start'}`}>
                  <div className={`rounded-2xl px-3 py-2 text-sm ${mine ? 'bg-navy text-white' : 'bg-black/5 text-ink'}`}>
                    {m.image_url && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={m.image_url} alt="" className="max-h-64 rounded-lg object-cover mb-1" />
                    )}
                    {m.content && <p className="whitespace-pre-wrap">{m.content}</p>}
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-ink/40">
                    <span>{fmtTime(m.created_at)}</span>
                    {mine && !selectMode && (
                      <button
                        className="opacity-0 group-hover:opacity-100 text-danger font-semibold transition"
                        disabled={pending}
                        onClick={() => removeMessage(m.id)}
                      >
                        Thu hồi
                      </button>
                    )}
                  </div>
                  {isLastMine && (
                    <span className="text-[11px] text-ink/40">
                      {m.read_at ? `Đã xem lúc ${fmtTime(m.read_at)}` : 'Đã gửi'}
                    </span>
                  )}
                </div>
              </div>
            );
          })
        ) : (
          <p className="text-sm text-ink/40 text-center my-auto">Chưa có tin nhắn nào. Hãy gửi lời chào đầu tiên!</p>
        )}
        <div ref={bottomRef} />
      </div>

      {preview && (
        <div className="relative w-fit">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="" className="max-h-32 rounded-lg object-cover" />
          <button
            type="button"
            className="absolute -top-2 -right-2 bg-white border border-black/15 rounded-full w-6 h-6 text-xs leading-none"
            onClick={clearImage}
          >
            ✕
          </button>
        </div>
      )}
      {error && <p className="text-xs text-danger font-semibold">{error}</p>}

      <form
        className="flex gap-2 items-end"
        onSubmit={(e) => { e.preventDefault(); submit(); }}
      >
        <label className="btn btn-sm cursor-pointer flex-none" title="Đính kèm ảnh">
          {compressing ? '…' : '📷'}
          <input
            ref={fileInputRef}
            type="file" accept="image/*" className="hidden" disabled={compressing}
            onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ''; }}
          />
        </label>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); } }}
          rows={1}
          placeholder="Nhắn gì đó…"
          className="flex-1 rounded-xl border border-black/15 px-3 py-2 text-sm resize-none"
        />
        <button type="submit" className="btn btn-primary flex-none" disabled={pending || compressing || (!text.trim() && !imageFile)}>
          {pending ? 'Đang gửi…' : 'Gửi'}
        </button>
      </form>
    </div>
  );
}
