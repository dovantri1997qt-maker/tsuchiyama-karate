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

/** Xoá nhiều buổi tập cùng lúc. */
export async function deletePractices(ids: string[]) {
  await requireStaff();
  if (!ids.length) return;
  const supabase = createClient();
  const { error } = await supabase.from('practice').delete().in('id', ids);
  if (error) throw new Error(error.message);
  revalidatePath('/lich-tap');
}

/** Tự tạo các buổi tập Thứ 7 / Chủ nhật cho một tháng, bỏ qua ngày đã có. Giờ tập và phòng của Thứ 7 và Chủ nhật có thể khác nhau. */
export async function generateWeekends(
  year: number, month: number, satTime: string, sunTime: string, satRoom: string, sunRoom: string
) {
  await requireStaff();
  const supabase = createClient();
  const from = `${year}-${String(month).padStart(2, '0')}-01`;
  const lastDay = new Date(year, month, 0).getDate();
  const to = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
  const { data: existing } = await supabase.from('practice').select('happened_on').gte('happened_on', from).lte('happened_on', to);
  const have = new Set((existing || []).map((r) => r.happened_on));
  const rows: { happened_on: string; time_range: string | null; room: string | null }[] = [];
  const d = new Date(year, month - 1, 1);
  while (d.getMonth() === month - 1) {
    const day = d.getDay();
    if (day === 0 || day === 6) {
      const iso = d.toISOString().slice(0, 10);
      const timeRange = day === 6 ? satTime : sunTime;
      const room = day === 6 ? satRoom : sunRoom;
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
