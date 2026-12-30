import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getSessionProfile, isStaff } from '@/lib/auth';
import NoiDungClient from './NoiDungClient';

export const dynamic = 'force-dynamic';

export default async function NoiDungPage() {
  const session = await getSessionProfile();
  if (!session || !isStaff(session.profile.role)) redirect('/');

  const supabase = createClient();
  const { data } = await supabase.from('site_content').select('*');
  const map = Object.fromEntries((data || []).map((r) => [r.key, r.value])) as Record<string, any>;

  return (
    <NoiDungClient
      brand={map.brand || {}}
      home={map.home || {}}
      dojoIntro={map.dojo_intro || { title: '', body: '' }}
      clubs={map.clubs || []}
      coaches={map.coaches || []}
      registration={map.registration || { steps: [] }}
      pageLayout={map.page_layout || {}}
    />
  );
}
