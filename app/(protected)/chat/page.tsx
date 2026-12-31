import { createClient } from '@/lib/supabase/server';
import { getSessionProfile } from '@/lib/auth';
import type { ChatMessage } from '@/lib/types';
import ChatClient from './ChatClient';
import type { Metadata } from 'next';

export const dynamic = 'force-dynamic';

// Chat nội bộ của các tài khoản đã đăng nhập — không cho Google thu thập.
export const metadata: Metadata = { title: 'Phòng chat chung', robots: { index: false, follow: false } };

const HISTORY_LIMIT = 200;

export default async function ChatPage() {
  const session = await getSessionProfile();
  const supabase = createClient();
  const { data } = await supabase
    .from('chat_messages')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(HISTORY_LIMIT);

  const initialMessages = ((data as ChatMessage[]) || []).slice().reverse();

  return (
    <ChatClient
      initialMessages={initialMessages}
      currentUserId={session!.userId}
      currentDisplayName={session!.profile.display_name || session!.profile.email || 'Thành viên'}
    />
  );
}
