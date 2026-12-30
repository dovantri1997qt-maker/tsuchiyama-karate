import { createClient } from '@/lib/supabase/server';
import { getSessionProfile, isStaff } from '@/lib/auth';
import type { Member, Due, MoneyEntry } from '@/lib/types';
import QuyClient from './QuyClient';

export const dynamic = 'force-dynamic';

export default async function QuyPage() {
  const supabase = createClient();
  const [{ data: members }, { data: dues }, { data: expenses }, { data: income }, { data: yearsRow }, { data: priceRow }] = await Promise.all([
    supabase.from('members').select('*'),
    supabase.from('dues').select('*'),
    supabase.from('expenses').select('*').order('happened_on', { ascending: false }),
    supabase.from('income').select('*').order('happened_on', { ascending: false }),
    supabase.from('settings').select('value').eq('key', 'years').maybeSingle(),
    supabase.from('settings').select('value').eq('key', 'pricePerMonth').maybeSingle(),
  ]);
  const session = await getSessionProfile();
  const years: number[] = (yearsRow?.value as number[])?.length ? (yearsRow!.value as number[]) : [new Date().getFullYear()];
  const pricePerMonth: number = typeof priceRow?.value === 'number' ? priceRow.value : 2500;

  return (
    <QuyClient
      members={(members as Member[]) || []}
      dues={(dues as Due[]) || []}
      expenses={(expenses as MoneyEntry[]) || []}
      income={(income as MoneyEntry[]) || []}
      years={years}
      pricePerMonth={pricePerMonth}
      canEdit={isStaff(session?.profile.role)}
    />
  );
}
