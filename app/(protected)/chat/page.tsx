import { createClient } from '@/lib/supabase/server';
import { getSessionProfile, isStaff, isAdmin } from '@/lib/auth';
import type { ChatMessage } from '@/lib/types';
import { getOnlineAccounts } from '@/app/actions-presence';
import ChatClient from './ChatClient';
import type { Metadata } from 'next';

export const dynamic = 'force-dynamic';

// Chat nội bộ của các tài khoản đã đăng nhập — không cho Google thu thập.
export const metadata: Metadata = { title: 'Phòng chat chung', robots: { index: false, follow: false } };

const HISTORY_LIMIT = 200;

export default async function ChatPage() {
  const session = await getSessionProfile();
  const supabase = createClient();

  // Lấy song song: lịch sử gần nhất + mọi tin đã ghim (có thể cũ hơn giới hạn lịch sử) + ai đang online.
  const [{ data: history }, { data: pinned }, initialOnlineAccounts] = await Promise.all([
    supabase.from('chat_messages').select('*').order('created_at', { ascending: false }).limit(HISTORY_LIMIT),
    supabase.from('chat_messages').select('*').eq('pinned', true).order('created_at', { ascending: true }).limit(50),
    getOnlineAccounts(),
  ]);

  const byId = new Map<string, ChatMessage>();
  ((pinned as ChatMessage[]) || []).forEach((m) => byId.set(m.id, m));
  ((history as ChatMessage[]) || []).slice().reverse().forEach((m) => byId.set(m.id, m));
  const initialMessages = Array.from(byId.values()).sort((a, b) => a.created_at.localeCompare(b.created_at));

  return (
    <ChatClient
      initialMessages={initialMessages}
      currentUserId={session!.userId}
      currentDisplayName={session!.profile.display_name || session!.profile.email || 'Thành viên'}
      currentRawNickname={session!.profile.display_name || ''}
      currentEmail={session!.profile.email || ''}
      isStaff={isStaff(session!.profile.role)}
      isAdmin={isAdmin(session!.profile.role)}
      initialOnlineAccounts={initialOnlineAccounts}
    />
  );
}
