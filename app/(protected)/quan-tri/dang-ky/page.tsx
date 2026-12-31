import { redirect } from 'next/navigation';
import { createAdminClient } from '@/lib/supabase/admin';
import { getSessionProfile, isStaff, isAdmin } from '@/lib/auth';
import type { RegistrationLead } from '@/lib/types';
import DangKyClient from './DangKyClient';

export const dynamic = 'force-dynamic';

export default async function DangKyPage() {
  const session = await getSessionProfile();
  if (!session || !isStaff(session.profile.role)) redirect('/');

  const admin = createAdminClient();
  const { data } = await admin.from('registrations').select('*').order('created_at', { ascending: false });

  // HLV chỉ xem danh sách; chỉ admin mới xoá được.
  return <DangKyClient leads={(data as RegistrationLead[]) || []} canDelete={isAdmin(session.profile.role)} />;
}
