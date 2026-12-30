'use server';

import { createClient } from '@/lib/supabase/server';
import { getSessionProfile, isStaff } from '@/lib/auth';
import { revalidatePath } from 'next/cache';

async function requireStaff() {
  const session = await getSessionProfile();
  if (!session || !isStaff(session.profile.role)) throw new Error('Bạn không có quyền thực hiện thao tác này.');
}

export async function addPractice(formData: FormData) {
  await requireStaff();
  const supabase = createClient();
  const happened_on = String(formData.get('happened_on') || '');
  if (!happened_on) throw new Error('Vui lòng chọn ngày.');
  const { error } = await supabase.from('practice').insert({
    happened_on,
    time_range: String(formData.get('time_range') || '').trim() || null,
    room: String(formData.get('room') || '').trim() || null,
    note: String(formData.get('note') || '').trim() || null,
  });
  if (error) throw new Error(error.message);
  revalidatePath('/lich-tap');
}

export async function deletePractice(id: string) {
  await requireStaff();
  const supabase = createClient();
  const { error } = await supabase.from('practice').delete().eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/lich-tap');
}

/** Tự tạo các buổi tập cuối tuần (Thứ 7 & Chủ nhật) cho 1 năm, bỏ qua ngày đã có. */
export async function generateWeekends(year: number, timeRange: string, room: string) {
  await requireStaff();
  const supabase = createClient();
  const { data: existing } = await supabase.from('practice').select('happened_on').gte('happened_on', `${year}-01-01`).lte('happened_on', `${year}-12-31`);
  const have = new Set((existing || []).map((r) => r.happened_on));
  const rows: { happened_on: string; time_range: string | null; room: string | null }[] = [];
  const d = new Date(year, 0, 1);
  while (d.getFullYear() === year) {
    const day = d.getDay();
    if (day === 0 || day === 6) {
      const iso = d.toISOString().slice(0, 10);
      if (!have.has(iso)) rows.push({ happened_on: iso, time_range: timeRange || null, room: room || null });
    }
    d.setDate(d.getDate() + 1);
  }
  if (rows.length) {
    const { error } = await supabase.from('practice').insert(rows);
    if (error) throw new Error(error.message);
  }
  revalidatePath('/lich-tap');
  return rows.length;
}
