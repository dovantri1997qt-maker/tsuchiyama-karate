import { createClient } from '@/lib/supabase/server';
import { getSessionProfile } from '@/lib/auth';
import type { Member, Due, MemberPublic } from '@/lib/types';
import HoSoClient from './HoSoClient';
import PublicHoSoClient from './PublicHoSoClient';

export const dynamic = 'force-dynamic';

export default async function HoSoPage() {
  const session = await getSessionProfile();
  const supabase = createClient();

  if (!session) {
    // Khách chưa đăng nhập: chỉ đọc từ view công khai (giới hạn cột), không đụng tới dues/quỹ.
    const { data } = await supabase.from('members_public').select('*');
    return <PublicHoSoClient members={(data as MemberPublic[]) || []} />;
  }

  const [{ data: members }, { data: dues }, { data: yearsRow }] = await Promise.all([
    supabase.from('members').select('*'),
    supabase.from('dues').select('*'),
    supabase.from('settings').select('value').eq('key', 'years').maybeSingle(),
  ]);
  const years: number[] = (yearsRow?.value as number[])?.length ? (yearsRow!.value as number[]) : [new Date().getFullYear()];
  return <HoSoClient members={(members as Member[]) || []} dues={(dues as Due[]) || []} years={years} />;
}
