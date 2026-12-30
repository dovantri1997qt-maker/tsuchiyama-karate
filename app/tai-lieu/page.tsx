import { createClient } from '@/lib/supabase/server';
import { getSessionProfile, isStaff } from '@/lib/auth';
import type { DocItem } from '@/lib/types';
import TaiLieuClient from './TaiLieuClient';

export const dynamic = 'force-dynamic';

export default async function TaiLieuPage() {
  const supabase = createClient();
  const { data } = await supabase.from('documents').select('*').order('created_at', { ascending: false });
  const session = await getSessionProfile();
  return <TaiLieuClient docs={(data as DocItem[]) || []} canEdit={isStaff(session?.profile.role)} />;
}
