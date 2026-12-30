import { createClient } from '@/lib/supabase/server';
import { getSessionProfile, isStaff } from '@/lib/auth';
import type { Member } from '@/lib/types';
import MembersClient from './MembersClient';

export const dynamic = 'force-dynamic';

export default async function MembersPage() {
  const supabase = createClient();
  const { data } = await supabase.from('members').select('*').order('code');
  const session = await getSessionProfile();
  return <MembersClient members={(data as Member[]) || []} canEdit={isStaff(session?.profile.role)} />;
}
