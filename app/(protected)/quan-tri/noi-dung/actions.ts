'use server';

import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getSessionProfile, isStaff } from '@/lib/auth';
import { revalidatePath } from 'next/cache';

async function requireStaff() {
  const session = await getSessionProfile();
  if (!session || !isStaff(session.profile.role)) throw new Error('Bạn không có quyền chỉnh sửa nội dung.');
}

export async function saveContent(key: string, value: unknown) {
  await requireStaff();
  const supabase = createClient();
  const { error } = await supabase.from('site_content').upsert({ key, value }, { onConflict: 'key' });
  if (error) throw new Error(error.message);
  revalidatePath('/');
  revalidatePath('/gioi-thieu');
  revalidatePath('/quan-tri/noi-dung');
}

export async function uploadContentPhoto(formData: FormData): Promise<string> {
  await requireStaff();
  const file = formData.get('photo') as File | null;
  if (!file || !file.size) throw new Error('Chưa chọn ảnh.');
  const admin = createAdminClient();
  const path = `content/${Date.now()}-${Math.random().toString(36).slice(2)}-${file.name}`;
  const { error } = await admin.storage.from('media').upload(path, file, { contentType: file.type });
  if (error) throw new Error(error.message);
  return admin.storage.from('media').getPublicUrl(path).data.publicUrl;
}
