import { createClient } from '@/lib/supabase/server';
import { getSessionProfile } from '@/lib/auth';
import type { DirectMessage, PublicProfile } from '@/lib/types';
import InboxClient from './InboxClient';
import type { Metadata } from 'next';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Tin nhắn',
  description: 'Hộp thư tin nhắn riêng giữa các tài khoản của câu lạc bộ Tsuchiyama Karate.',
};

export default async function InboxPage() {
  const session = await getSessionProfile();
  if (!session) return null; // layout (protected) đã redirect /dang-nhap trước khi tới đây.

  const supabase = createClient();
  const [{ data: messages }, { data: contacts }] = await Promise.all([
    supabase
      .from('direct_messages')
      .select('*')
      .or(`sender_id.eq.${session.userId},recipient_id.eq.${session.userId}`)
      .order('created_at', { ascending: false }),
    supabase.from('profiles_public').select('*').neq('id', session.userId).order('display_name'),
  ]);

  return (
    <InboxClient
      myUserId={session.userId}
      messages={(messages as DirectMessage[] | null) || []}
      contacts={(contacts as PublicProfile[] | null) || []}
    />
  );
}
