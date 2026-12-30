import { createClient } from '@/lib/supabase/server';
import { getSessionProfile, isStaff } from '@/lib/auth';
import type { Practice } from '@/lib/types';
import LichTapClient from './LichTapClient';
import type { Metadata } from 'next';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Lịch tập',
  description: 'Lịch tập luyện của câu lạc bộ Tsuchiyama Karate.',
};

export default async function LichTapPage() {
  const supabase = createClient();
  const { data } = await supabase.from('practice').select('*').order('happened_on');
  const session = await getSessionProfile();
  return <LichTapClient practice={(data as Practice[]) || []} canEdit={isStaff(session?.profile.role)} />;
}
