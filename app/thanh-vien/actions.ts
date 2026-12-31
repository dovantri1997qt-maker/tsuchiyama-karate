'use server';

import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getSessionProfile, isAdmin } from '@/lib/auth';
import { revalidatePath } from 'next/cache';

// Chỉ admin được sửa danh sách thành viên (HLV chỉ xem/in).
async function requireStaff() {
  const session = await getSessionProfile();
  if (!session || !isAdmin(session.profile.role)) throw new Error('Chỉ admin mới có quyền chỉnh sửa Thành viên.');
  return session;
}

async function nextCode(): Promise<string> {
  const supabase = createClient();
  const { data } = await supabase.from('members').select('code');
  const used = (data || []).map((m) => parseInt(m.code, 10)).filter((n) => !isNaN(n));
  return String((used.length ? Math.max(...used) : 0) + 1).padStart(4, '0');
}

export async function saveMember(formData: FormData) {
  await requireStaff();
  const id = String(formData.get('id') || '');
  const file = formData.get('photo') as File | null;
  const supabase = createClient();

  let photo_url: string | null = (formData.get('existing_photo_url') as string) || null;
  if (file && file.size > 0) {
    const admin = createAdminClient();
    const path = `members/${Date.now()}-${Math.random().toString(36).slice(2)}-${file.name}`;
    const { error: upErr } = await admin.storage.from('media').upload(path, file, { contentType: file.type });
    if (upErr) throw new Error('Tải ảnh lên thất bại: ' + upErr.message);
    photo_url = admin.storage.from('media').getPublicUrl(path).data.publicUrl;
  }

  const data = {
    name: String(formData.get('name') || '').trim(),
    dob: String(formData.get('dob') || '') || null,
    gender: String(formData.get('gender') || ''),
    parent: String(formData.get('parent') || '').trim(),
    phone: String(formData.get('phone') || '').trim(),
    facebook: String(formData.get('facebook') || '').trim() || null,
    belt: String(formData.get('belt') || 'Trắng'),
    join_date: String(formData.get('join_date') || '') || null,
    status: String(formData.get('status') || 'Đang tập'),
    leave_date: String(formData.get('leave_date') || '') || null,
    price_type_id: String(formData.get('price_type_id') || '') || null,
    note: String(formData.get('note') || '').trim(),
    achievements: String(formData.get('achievements') || '').trim() || null,
    photo_url,
  };
  if (!data.name) throw new Error('Vui lòng nhập họ tên.');

  if (id) {
    const { error } = await supabase.from('members').update(data).eq('id', id);
    if (error) throw new Error(error.message);
  } else {
    const code = await nextCode();
    const { error } = await supabase.from('members').insert({ ...data, code });
    if (error) throw new Error(error.message);
  }
  // Trang Hồ sơ thành viên đã gộp chung /ho-so + /thanh-vien cũ vào 1 route duy nhất.
  revalidatePath('/thanh-vien');
  revalidatePath('/sinh-nhat');
}

export async function deleteMember(id: string) {
  await requireStaff();
  const supabase = createClient();
  const { error } = await supabase.from('members').delete().eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/thanh-vien');
}
