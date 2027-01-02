import { notFound } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { getSessionProfile } from '@/lib/auth';
import type { DirectMessage, PublicProfile } from '@/lib/types';
import { markThreadRead } from '../actions';
import ThreadClient from './ThreadClient';
import type { Metadata } from 'next';
import { DM_INITIAL_PAGE_SIZE } from '@/lib/dmLimit';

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
  // Chỉ tải sẵn DM_INITIAL_PAGE_SIZE tin GẦN NHẤT (lấy theo thứ tự mới→cũ rồi đảo lại) để trang mở
  // nhanh dù lịch sử trò chuyện dài bao lâu — tin cũ hơn tải thêm bằng nút "Tải thêm tin cũ hơn".
  const [{ data: other }, { data: recentDesc }] = await Promise.all([
    supabase.from('profiles_public').select('*').eq('id', params.userId).maybeSingle(),
    supabase
      .from('direct_messages')
      .select('*')
      .or(`and(sender_id.eq.${session.userId},recipient_id.eq.${params.userId}),and(sender_id.eq.${params.userId},recipient_id.eq.${session.userId})`)
      .order('created_at', { ascending: false })
      .limit(DM_INITIAL_PAGE_SIZE),
  ]);
  if (!other) notFound();

  const messages = ((recentDesc as DirectMessage[] | null) || []).slice().reverse();
  // Nếu tải đủ đúng 1 trang thì TẠM coi là có thể còn tin cũ hơn — bấm "Tải thêm" mà hết thật thì
  // nút sẽ tự ẩn, không cần đếm tổng số tin trước (đỡ thêm 1 truy vấn không cần thiết).
  const hasMoreOlder = messages.length === DM_INITIAL_PAGE_SIZE;

  // Vào xem thread này nghĩa là đã đọc hết tin của người kia gửi cho mình.
  await markThreadRead(params.userId);

  return (
    <div className="flex flex-col gap-4">
      <Link href="/tai-khoan" className="text-sm font-semibold text-navy hover:underline w-fit">← Tất cả tin nhắn</Link>
      <ThreadClient
        myUserId={session.userId}
        other={other as PublicProfile}
        initialMessages={messages}
        initialHasMoreOlder={hasMoreOlder}
      />
    </div>
  );
}
