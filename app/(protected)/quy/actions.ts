'use server';

import { createClient } from '@/lib/supabase/server';
import { getSessionProfile, isStaff } from '@/lib/auth';
import { revalidatePath } from 'next/cache';

async function requireStaff() {
  const session = await getSessionProfile();
  if (!session || !isStaff(session.profile.role)) throw new Error('Bạn không có quyền thực hiện thao tác này.');
}

/** Bấm vòng: trống → O (đã đóng) → X (chưa đóng) → trống */
export async function cycleDue(year: number, member_id: string, month: number, current: 'O' | 'X' | '') {
  await requireStaff();
  const supabase = createClient();
  const next = current === '' ? 'O' : current === 'O' ? 'X' : '';
  if (next === '') {
    const { error } = await supabase.from('dues').delete().match({ year, member_id, month });
    if (error) throw new Error(error.message);
  } else {
    const { error } = await supabase.from('dues').upsert({ year, member_id, month, status: next }, { onConflict: 'year,member_id,month' });
    if (error) throw new Error(error.message);
  }
  revalidatePath('/quy');
}

export async function addMoney(table: 'expenses' | 'income', formData: FormData) {
  await requireStaff();
  const supabase = createClient();
  const { error } = await supabase.from(table).insert({
    year: Number(formData.get('year')),
    content: String(formData.get('content') || '').trim(),
    person: String(formData.get('person') || '').trim() || null,
    happened_on: String(formData.get('happened_on') || '') || null,
    amount: Number(formData.get('amount') || 0),
    note: String(formData.get('note') || '').trim() || null,
  });
  if (error) throw new Error(error.message);
  revalidatePath('/quy');
}

export async function deleteMoney(table: 'expenses' | 'income', id: string) {
  await requireStaff();
  const supabase = createClient();
  const { error } = await supabase.from(table).delete().eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/quy');
}
