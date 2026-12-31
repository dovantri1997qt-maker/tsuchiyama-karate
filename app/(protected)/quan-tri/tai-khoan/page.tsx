import { redirect } from 'next/navigation';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { getSessionProfile } from '@/lib/auth';
import type { Member, Profile, Presence } from '@/lib/types';
import { getOnlineAccounts } from '@/app/actions-presence';
import TaiKhoanClient from './TaiKhoanClient';

export const dynamic = 'force-dynamic';

// Xem như "đang hoạt động" nếu còn nhịp (heartbeat) trong 2 phút gần nhất.
const ONLINE_WINDOW_MS = 2 * 60_000;
// Dọn bớt các bản ghi presence quá cũ (không cần cron riêng) mỗi lần trang này được admin mở.
const STALE_MS = 24 * 60 * 60_000;

export default async function TaiKhoanPage() {
  const session = await getSessionProfile();
  if (!session || session.profile.role !== 'admin') redirect('/');

  const admin = createAdminClient();
  const supabase = createClient();
  const now = Date.now();

  await admin.from('presence').delete().lt('last_seen', new Date(now - STALE_MS).toISOString());

  const [{ data: profiles }, { data: members }, { data: presenceRows }, initialOnlineAccounts] = await Promise.all([
    admin.from('profiles').select('*').order('created_at'),
    supabase.from('members').select('*').order('code'),
    admin.from('presence').select('*').gte('last_seen', new Date(now - ONLINE_WINDOW_MS).toISOString()).order('last_seen', { ascending: false }),
    getOnlineAccounts(),
  ]);

  return (
    <TaiKhoanClient
      profiles={(profiles as Profile[]) || []}
      members={(members as Member[]) || []}
      presence={(presenceRows as Presence[]) || []}
      initialOnlineAccounts={initialOnlineAccounts}
    />
  );
}
