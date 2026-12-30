'use server';

import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getSessionProfile, isStaff } from '@/lib/auth';
import { revalidatePath } from 'next/cache';

export async function createPost(formData: FormData) {
  const session = await getSessionProfile();
  if (!session || !isStaff(session.profile.role)) throw new Error('Không có quyền đăng bài.');

  const title = String(formData.get('title') || '').trim();
  const body = String(formData.get('body') || '').trim();
  const file = formData.get('image') as File | null;

  let image_url: string | null = null;
  if (file && file.size > 0) {
    const admin = createAdminClient();
    const path = `posts/${Date.now()}-${Math.random().toString(36).slice(2)}-${file.name}`;
    const { error: upErr } = await admin.storage.from('media').upload(path, file, { contentType: file.type });
    if (upErr) throw new Error('Tải ảnh lên thất bại: ' + upErr.message);
    image_url = admin.storage.from('media').getPublicUrl(path).data.publicUrl;
  }

  const supabase = createClient();
  const { error } = await supabase.from('posts').insert({ title, body, image_url });
  if (error) throw new Error(error.message);
  revalidatePath('/');
}

export async function deletePost(id: string) {
  const session = await getSessionProfile();
  if (!session || !isStaff(session.profile.role)) throw new Error('Không có quyền xoá.');
  const supabase = createClient();
  const { error } = await supabase.from('posts').delete().eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/');
}
