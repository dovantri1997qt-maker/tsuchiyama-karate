import { notFound } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { getSessionProfile } from '@/lib/auth';
import type { DirectMessage, PublicProfile } from '@/lib/types';
import { markThreadRead } from '../actions';
import ThreadClient from './ThreadClient';
import type { Metadata } from 'next';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: { userId: string } }): Promise<Metadata> {
  const supabase = createClient();
  const { data: other } = await supabase.from('profiles_public').select('display_name').eq('id', params.userId).maybeSingle();
  return { title: other?.display_name ? `Tin nhắn · ${other.display_name}` : 'Tin nhắn' };
}

export default async function ThreadPage({ params }: { params: { userId: string } }) {
  const session = await getSessionProfile();
  if (!session) return null;
  if (params.userId === session.userId) notFound();

  const supabase = createClient();
  const [{ data: other }, { data: messages }] = await Promise.all([
    supabase.from('profiles_public').select('*').eq('id', params.userId).maybeSingle(),
    supabase
      .from('direct_messages')
      .select('*')
      .or(`and(sender_id.eq.${session.userId},recipient_id.eq.${params.userId}),and(sender_id.eq.${params.userId},recipient_id.eq.${session.userId})`)
      .order('created_at', { ascending: true }),
  ]);
  if (!other) notFound();

  // Vào xem thread này nghĩa là đã đọc hết tin của người kia gửi cho mình.
  await markThreadRead(params.userId);

  return (
    <div className="flex flex-col gap-4">
      <Link href="/tai-khoan" className="text-sm font-semibold text-navy hover:underline w-fit">← Tất cả tin nhắn</Link>
      <ThreadClient
        myUserId={session.userId}
        other={other as PublicProfile}
        initialMessages={(messages as DirectMessage[] | null) || []}
      />
    </div>
  );
}
