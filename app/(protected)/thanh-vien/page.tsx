import { createClient } from '@/lib/supabase/server';
import { getSessionProfile, isAdmin, isStaff } from '@/lib/auth';
import type { Member, DuesPriceType, PublicProfile } from '@/lib/types';
import MembersClient from './MembersClient';

export const dynamic = 'force-dynamic';

const DEFAULT_PRICE_TYPES: DuesPriceType[] = [{ id: 'standard', label: 'Tiêu chuẩn', amount: 2500 }];

export default async function MembersPage() {
  const supabase = createClient();
  const [{ data }, { data: priceTypesRow }, { data: profiles }] = await Promise.all([
    supabase.from('members').select('*').order('code'),
    supabase.from('settings').select('value').eq('key', 'dues_price_types').maybeSingle(),
    supabase.from('profiles_public').select('*'),
  ]);
  const session = await getSessionProfile();
  const priceTypes: DuesPriceType[] = (priceTypesRow?.value as DuesPriceType[])?.length
    ? (priceTypesRow!.value as DuesPriceType[]) : DEFAULT_PRICE_TYPES;

  // Mã hoá member_id -> tài khoản (nếu có) để hiện nút "Nhắn tin" ngay trong hồ sơ thành viên.
  const accountIdByMemberId: Record<string, string> = {};
  ((profiles as PublicProfile[] | null) || []).forEach((p) => {
    if (p.member_id) accountIdByMemberId[p.member_id] = p.id;
  });

  return (
    <MembersClient
      members={(data as Member[]) || []}
      priceTypes={priceTypes}
      canEdit={isAdmin(session?.profile.role)}
      canPrint={isStaff(session?.profile.role)}
      accountIdByMemberId={accountIdByMemberId}
      myUserId={session?.userId || null}
    />
  );
}
