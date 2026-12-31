import { createClient } from '@/lib/supabase/server';
import { getSessionProfile, isAdmin, isStaff } from '@/lib/auth';
import type { Member, Due, MoneyEntry, DuesPriceType, DueSymbol } from '@/lib/types';
import QuyClient from './QuyClient';

export const dynamic = 'force-dynamic';

const DEFAULT_PRICE_TYPES: DuesPriceType[] = [{ id: 'standard', label: 'Tiêu chuẩn', amount: 2500 }];
const DEFAULT_SYMBOLS: DueSymbol[] = [
  { code: 'O', label: 'Đã đóng', counts: true },
  { code: 'X', label: 'Chưa đóng', counts: false },
];

export default async function QuyPage() {
  const supabase = createClient();
  const [
    { data: members }, { data: dues }, { data: expenses }, { data: income },
    { data: yearsRow }, { data: priceTypesRow }, { data: symbolsRow },
  ] = await Promise.all([
    supabase.from('members').select('*'),
    supabase.from('dues').select('*'),
    supabase.from('expenses').select('*').order('happened_on', { ascending: false }),
    supabase.from('income').select('*').order('happened_on', { ascending: false }),
    supabase.from('settings').select('value').eq('key', 'years').maybeSingle(),
    supabase.from('settings').select('value').eq('key', 'dues_price_types').maybeSingle(),
    supabase.from('settings').select('value').eq('key', 'due_symbols').maybeSingle(),
  ]);
  const session = await getSessionProfile();
  const years: number[] = (yearsRow?.value as number[])?.length ? (yearsRow!.value as number[]) : [new Date().getFullYear()];
  const duesPriceTypes: DuesPriceType[] = (priceTypesRow?.value as DuesPriceType[])?.length
    ? (priceTypesRow!.value as DuesPriceType[]) : DEFAULT_PRICE_TYPES;
  const dueSymbols: DueSymbol[] = (symbolsRow?.value as DueSymbol[])?.length
    ? (symbolsRow!.value as DueSymbol[]) : DEFAULT_SYMBOLS;

  return (
    <QuyClient
      members={(members as Member[]) || []}
      dues={(dues as Due[]) || []}
      expenses={(expenses as MoneyEntry[]) || []}
      income={(income as MoneyEntry[]) || []}
      years={years}
      duesPriceTypes={duesPriceTypes}
      dueSymbols={dueSymbols}
      canEdit={isAdmin(session?.profile.role)}
      canPrint={isStaff(session?.profile.role)}
    />
  );
}
