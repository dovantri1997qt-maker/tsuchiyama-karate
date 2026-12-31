import { createClient } from '@/lib/supabase/server';
import { getSessionProfile, isAdmin, isStaff } from '@/lib/auth';
import type { Member, Due, MemberPublic, DueSymbol, DuesPriceType, PublicProfile } from '@/lib/types';
import type { Metadata } from 'next';
import ThanhVienClient from './ThanhVienClient';
import PublicThanhVienClient from './PublicThanhVienClient';

// Trang "Hồ sơ thành viên" — gộp trang Hồ sơ (xem phóng lớn 1 người + Quỹ năm) và trang Thành
// viên (danh sách, tìm kiếm, thêm/sửa) cũ làm một. Có thông tin cá nhân từng thành viên nên
// không cho Google thu thập/lập chỉ mục.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export const dynamic = 'force-dynamic';

const DEFAULT_SYMBOLS: DueSymbol[] = [
  { code: 'O', label: 'Đã đóng', counts: true },
  { code: 'X', label: 'Chưa đóng', counts: false },
];
const DEFAULT_PRICE_TYPES: DuesPriceType[] = [{ id: 'standard', label: 'Tiêu chuẩn', amount: 2500 }];

export default async function ThanhVienPage() {
  const session = await getSessionProfile();
  const supabase = createClient();

  if (!session) {
    // Khách chưa đăng nhập: chỉ đọc từ view công khai (giới hạn cột), không đụng tới dues/quỹ,
    // và không hiện các thành viên đã nghỉ tập.
    const { data } = await supabase.from('members_public').select('*').neq('status', 'Đã nghỉ');
    return <PublicThanhVienClient members={(data as MemberPublic[]) || []} />;
  }

  const [
    { data: members }, { data: dues }, { data: yearsRow }, { data: symbolsRow },
    { data: priceTypesRow }, { data: profiles },
  ] = await Promise.all([
    supabase.from('members').select('*'),
    supabase.from('dues').select('*'),
    supabase.from('settings').select('value').eq('key', 'years').maybeSingle(),
    supabase.from('settings').select('value').eq('key', 'due_symbols').maybeSingle(),
    supabase.from('settings').select('value').eq('key', 'dues_price_types').maybeSingle(),
    supabase.from('profiles_public').select('*'),
  ]);

  const years: number[] = (yearsRow?.value as number[])?.length ? (yearsRow!.value as number[]) : [new Date().getFullYear()];
  const dueSymbols: DueSymbol[] = (symbolsRow?.value as DueSymbol[])?.length ? (symbolsRow!.value as DueSymbol[]) : DEFAULT_SYMBOLS;
  const priceTypes: DuesPriceType[] = (priceTypesRow?.value as DuesPriceType[])?.length
    ? (priceTypesRow!.value as DuesPriceType[]) : DEFAULT_PRICE_TYPES;

  // Mã hoá member_id -> tài khoản (nếu có) để hiện nút "Nhắn tin" ngay trong khung Hồ sơ.
  const accountIdByMemberId: Record<string, string> = {};
  ((profiles as PublicProfile[] | null) || []).forEach((p) => {
    if (p.member_id) accountIdByMemberId[p.member_id] = p.id;
  });

  return (
    <ThanhVienClient
      members={(members as Member[]) || []}
      dues={(dues as Due[]) || []}
      years={years}
      dueSymbols={dueSymbols}
      priceTypes={priceTypes}
      canEdit={isAdmin(session.profile.role)}
      canPrint={isStaff(session.profile.role)}
      accountIdByMemberId={accountIdByMemberId}
      myUserId={session.userId}
    />
  );
}
