import { createClient } from '@/lib/supabase/server';
import { getSessionProfile, isAdmin, isStaff } from '@/lib/auth';
import type { Member, DuesPriceType } from '@/lib/types';
import MembersClient from './MembersClient';

export const dynamic = 'force-dynamic';

const DEFAULT_PRICE_TYPES: DuesPriceType[] = [{ id: 'standard', label: 'Tiêu chuẩn', amount: 2500 }];

export default async function MembersPage() {
  const supabase = createClient();
  const [{ data }, { data: priceTypesRow }] = await Promise.all([
    supabase.from('members').select('*').order('code'),
    supabase.from('settings').select('value').eq('key', 'dues_price_types').maybeSingle(),
  ]);
  const session = await getSessionProfile();
  const priceTypes: DuesPriceType[] = (priceTypesRow?.value as DuesPriceType[])?.length
    ? (priceTypesRow!.value as DuesPriceType[]) : DEFAULT_PRICE_TYPES;
  return (
    <MembersClient
      members={(data as Member[]) || []}
      priceTypes={priceTypes}
      canEdit={isAdmin(session?.profile.role)}
      canPrint={isStaff(session?.profile.role)}
    />
  );
}
