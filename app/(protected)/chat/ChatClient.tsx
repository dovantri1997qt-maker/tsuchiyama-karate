'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { ChatMessage } from '@/lib/types';

function fmtTime(s: string) {
  const d = new Date(s);
  const today = new Date();
  const sameDay = d.toDateString() === today.toDateString();
  return sameDay
    ? d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

export default function ChatClient({
  initialMessages, currentUserId, currentDisplayName,
}: { initialMessages: ChatMessage[]; currentUserId: string; currentDisplayName: string }) {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [online, setOnline] = useState(true);
  const [debug, setDebug] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);
  const supabase = useMemo(() => createClient(), []);

  // CHẨN ĐOÁN TẠM THỜI — sẽ xoá sau khi xác định xong nguyên nhân lỗi gửi tin nhắn.
  useEffect(() => {
    (async () => {
      const cookieNames = document.cookie.split(';').map((c) => c.trim().split('=')[0]).filter((n) => n.startsWith('sb-'));
      const { data, error } = await supabase.auth.getSession();
      setDebug(
        `cookies sb-*: ${cookieNames.join(', ') || '(không có)'} | session: ${data.session ? 'CÓ (uid ' + data.session.user.id.slice(0, 8) + ')' : 'KHÔNG'} | lỗi: ${error?.message || 'không'}`
      );
    })();
  }, [supabase]);

  // Theo dõi tin nhắn mới gần như ngay lập tức bằng Supabase Realtime.
  useEffect(() => {
    const channel = supabase
      .channel('chat-messages')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'chat_messages' },
        (payload) => {
          const row = payload.new as ChatMessage;
          setMessages((prev) => (prev.some((m) => m.id === row.id) ? prev : [...prev, row]));
        }
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'chat_messages' },
        (payload) => {
          const old = payload.old as { id: string };
          setMessages((prev) => prev.filter((m) => m.id !== old.id));
        }
      )
      .subscribe((status) => setOnline(status === 'SUBSCRIBED'));

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  async function send() {
    const content = text.trim();
    if (!content || sending) return;
    setSending(true);
    setError('');
    const { error: insertError } = await supabase.from('chat_messages').insert({
      sender_id: currentUserId,
      sender_name: currentDisplayName,
      content,
    });
    setSending(false);
    if (insertError) {
      setError('Gửi tin nhắn thất bại, thử lại nhé.');
      return;
    }
    setText('');
  }

  return (
    <div className="flex flex-col gap-3 h-[calc(100vh-180px)] min-h-[420px]">
      <div className="flex items-center justify-between">
        <h1 className="font-extrabold text-lg">Phòng chat chung</h1>
        <span className={`text-xs font-semibold px-2 py-1 rounded-full ${online ? 'bg-infoBg text-info' : 'bg-black/5 text-ink/40'}`}>
          {online ? '● Đang kết nối' : '○ Đang kết nối lại…'}
        </span>
      </div>

      <div className="card flex-1 overflow-y-auto flex flex-col gap-2.5 p-4">
        {messages.length === 0 && (
          <p className="text-ink/40 text-sm m-auto">Chưa có tin nhắn nào. Hãy là người đầu tiên bắt chuyện!</p>
        )}
        {messages.map((m) => {
          const mine = m.sender_id === currentUserId;
          return (
            <div key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
              {!mine && <span className="text-xs font-semibold text-ink/50 px-1">{m.sender_name}</span>}
              <div
                className={`max-w-[80%] sm:max-w-[65%] rounded-2xl px-3.5 py-2 text-sm whitespace-pre-wrap break-words
                  ${mine ? 'bg-navy text-white rounded-br-sm' : 'bg-black/5 text-ink rounded-bl-sm'}`}
              >
                {m.content}
              </div>
              <span className="text-[11px] text-ink/35 px-1 mt-0.5">{fmtTime(m.created_at)}</span>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {debug && <p className="text-[10px] text-ink/40 break-all">[debug] {debug}</p>}
      {error && <p className="text-sm text-danger">{error}</p>}

      <form
        className="flex gap-2 no-print"
        onSubmit={(e) => { e.preventDefault(); send(); }}
      >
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
        <button type="submit" className="btn btn-primary flex-none" disabled={sending || !text.trim()}>
          {sending ? 'Đang gửi…' : 'Gửi'}
        </button>
      </form>
    </div>
  );
}
