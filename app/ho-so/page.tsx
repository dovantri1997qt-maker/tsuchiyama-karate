import { createClient } from '@/lib/supabase/server';
import { getSessionProfile, isStaff } from '@/lib/auth';
import type { Member, Due, MemberPublic, DueSymbol } from '@/lib/types';
import type { Metadata } from 'next';

// Trang hồ sơ có thông tin cá nhân từng thành viên — không cho Google thu thập/lập chỉ mục.
export const metadata: Metadata = { robots: { index: false, follow: false } };
import HoSoClient from './HoSoClient';
import PublicHoSoClient from './PublicHoSoClient';

export const dynamic = 'force-dynamic';

const DEFAULT_SYMBOLS: DueSymbol[] = [
  { code: 'O', label: 'Đã đóng', counts: true },
  { code: 'X', label: 'Chưa đóng', counts: false },
];

export default async function HoSoPage() {
  const session = await getSessionProfile();
  const supabase = createClient();

  if (!session) {
    // Khách chưa đăng nhập: chỉ đọc từ view công khai (giới hạn cột), không đụng tới dues/quỹ.
    const { data } = await supabase.from('members_public').select('*');
    return <PublicHoSoClient members={(data as MemberPublic[]) || []} />;
  }

  const [{ data: members }, { data: dues }, { data: yearsRow }, { data: symbolsRow }] = await Promise.all([
    supabase.from('members').select('*'),
    supabase.from('dues').select('*'),
    supabase.from('settings').select('value').eq('key', 'years').maybeSingle(),
    supabase.from('settings').select('value').eq('key', 'due_symbols').maybeSingle(),
  ]);
  const years: number[] = (yearsRow?.value as number[])?.length ? (yearsRow!.value as number[]) : [new Date().getFullYear()];
  const dueSymbols: DueSymbol[] = (symbolsRow?.value as DueSymbol[])?.length ? (symbolsRow!.value as DueSymbol[]) : DEFAULT_SYMBOLS;
  return (
    <HoSoClient
      members={(members as Member[]) || []}
      dues={(dues as Due[]) || []}
      years={years}
      dueSymbols={dueSymbols}
      canPrint={isStaff(session.profile.role)}
    />
  );
}
