import { redirect } from 'next/navigation';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { getSessionProfile } from '@/lib/auth';
import type { Member, Profile } from '@/lib/types';
import TaiKhoanClient from './TaiKhoanClient';

export const dynamic = 'force-dynamic';

export default async function TaiKhoanPage() {
  const session = await getSessionProfile();
  if (!session || session.profile.role !== 'admin') redirect('/');

  const admin = createAdminClient();
  const supabase = createClient();
  const [{ data: profiles }, { data: members }] = await Promise.all([
    admin.from('profiles').select('*').order('created_at'),
    supabase.from('members').select('*').order('code'),
  ]);

  return <TaiKhoanClient profiles={(profiles as Profile[]) || []} members={(members as Member[]) || []} />;
}
