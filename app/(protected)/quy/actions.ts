'use server';

import { createClient } from '@/lib/supabase/server';
import { getSessionProfile, isAdmin } from '@/lib/auth';
import type { DuesPriceType, DueSymbol } from '@/lib/types';
import { revalidatePath } from 'next/cache';

const DEFAULT_PRICE_TYPES: DuesPriceType[] = [{ id: 'standard', label: 'Tiêu chuẩn', amount: 2500 }];
const DEFAULT_SYMBOLS: DueSymbol[] = [
  { code: 'O', label: 'Đã đóng', counts: true },
  { code: 'X', label: 'Chưa đóng', counts: false },
];

// Chỉ admin được sửa Quỹ — HLV chỉ xem (theo yêu cầu hạn chế quyền quỹ của HLV).
async function requireStaff() {
  const session = await getSessionProfile();
  if (!session || !isAdmin(session.profile.role)) throw new Error('Chỉ admin mới có quyền chỉnh sửa Quỹ.');
}

/**
 * Bấm vòng qua danh sách ký hiệu tự chọn (settings.due_symbols): trống → ký hiệu 1 → ký hiệu 2 → … → trống.
 * Khi đặt một ký hiệu "tính tiền" (counts=true), số tiền của loại đơn giá đang gán cho thành viên sẽ được
 * khoá lại vào dòng dues đó — nếu sau này đổi đơn giá, số liệu cũ đã lưu sẽ KHÔNG bị thay đổi.
 */
export async function cycleDue(year: number, member_id: string, month: number, current: string) {
  await requireStaff();
  const supabase = createClient();

  const [{ data: symbolRow }, { data: priceRow }, { data: memberRow }] = await Promise.all([
    supabase.from('settings').select('value').eq('key', 'due_symbols').maybeSingle(),
    supabase.from('settings').select('value').eq('key', 'dues_price_types').maybeSingle(),
    supabase.from('members').select('price_type_id').eq('id', member_id).maybeSingle(),
  ]);
  const symbols: DueSymbol[] = (symbolRow?.value as DueSymbol[])?.length ? (symbolRow!.value as DueSymbol[]) : DEFAULT_SYMBOLS;
  const priceTypes: DuesPriceType[] = (priceRow?.value as DuesPriceType[])?.length ? (priceRow!.value as DuesPriceType[]) : DEFAULT_PRICE_TYPES;

  const codes = symbols.map((s) => s.code);
  const idx = codes.indexOf(current);
  const next = idx === -1 ? codes[0] : idx === codes.length - 1 ? '' : codes[idx + 1];

  if (!next) {
    const { error } = await supabase.from('dues').delete().match({ year, member_id, month });
    if (error) throw new Error(error.message);
  } else {
    const def = symbols.find((s) => s.code === next);
    let amount = 0;
    if (def?.counts) {
      const pt = priceTypes.find((p) => p.id === memberRow?.price_type_id) || priceTypes[0];
      amount = pt?.amount || 0;
    }
    const { error } = await supabase.from('dues').upsert(
      { year, member_id, month, status: next, amount },
      { onConflict: 'year,member_id,month' }
    );
    if (error) throw new Error(error.message);
  }
  revalidatePath('/quy');
}

/** Lưu danh sách các loại đơn giá quỹ lớp. Chỉ áp dụng cho các lần đánh dấu MỚI — không ảnh hưởng số liệu cũ đã khoá. */
export async function saveDuesPriceTypes(list: DuesPriceType[]) {
  await requireStaff();
  const cleaned = list
    .map((p) => ({ id: String(p.id || '').trim(), label: String(p.label || '').trim(), amount: Number(p.amount) || 0 }))
    .filter((p) => p.id && p.label);
  if (!cleaned.length) throw new Error('Cần ít nhất một loại đơn giá.');
  const supabase = createClient();
  const { error } = await supabase.from('settings').upsert({ key: 'dues_price_types', value: cleaned }, { onConflict: 'key' });
  if (error) throw new Error(error.message);
  revalidatePath('/quy');
  revalidatePath('/thanh-vien');
}

/** Lưu danh sách ký hiệu tự chọn cho bảng đóng quỹ hàng tháng. */
export async function saveDueSymbols(list: DueSymbol[]) {
  await requireStaff();
  const cleaned = list
    .map((s) => ({ code: String(s.code || '').trim().slice(0, 8), label: String(s.label || '').trim(), counts: !!s.counts }))
    .filter((s) => s.code && s.label);
  if (!cleaned.length) throw new Error('Cần ít nhất một ký hiệu.');
  const codes = new Set(cleaned.map((s) => s.code));
  if (codes.size !== cleaned.length) throw new Error('Mã ký hiệu không được trùng nhau.');
  const supabase = createClient();
  const { error } = await supabase.from('settings').upsert({ key: 'due_symbols', value: cleaned }, { onConflict: 'key' });
  if (error) throw new Error(error.message);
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

/** Sửa một khoản chi/thu đã nhập (nội dung, ngày, người, số tiền, ghi chú). Chỉ admin được sửa. */
export async function updateMoney(
  table: 'expenses' | 'income',
  id: string,
  data: { content: string; person: string; happened_on: string; amount: number; note: string }
) {
  await requireStaff();
  const content = String(data.content || '').trim();
  if (!content) throw new Error('Vui lòng nhập nội dung.');
  const happened_on = String(data.happened_on || '').trim();
  if (!happened_on) throw new Error('Vui lòng nhập ngày.');

  const supabase = createClient();
  const { error } = await supabase.from(table).update({
    content,
    person: String(data.person || '').trim() || null,
    happened_on,
    amount: Number(data.amount) || 0,
    note: String(data.note || '').trim() || null,
  }).eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/quy');
}
