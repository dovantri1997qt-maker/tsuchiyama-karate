import { createClient } from '@/lib/supabase/server';
import { getSessionProfile, isStaff } from '@/lib/auth';
import type { DocItem } from '@/lib/types';
import TaiLieuClient from './TaiLieuClient';
import type { Metadata } from 'next';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Tài liệu & Bài quyền',
  description: 'Tài liệu học tập, video hướng dẫn và bài quyền Karate của câu lạc bộ Tsuchiyama Karate.',
};

export default async function TaiLieuPage() {
  const supabase = createClient();
  const { data } = await supabase.from('documents').select('*').order('created_at', { ascending: false });
  const session = await getSessionProfile();
  return <TaiLieuClient docs={(data as DocItem[]) || []} canEdit={isStaff(session?.profile.role)} />;
}
