'use server';

import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getSessionProfile, isAdmin, isStaff } from '@/lib/auth';
import type { PostBlock } from '@/lib/types';
import { revalidatePath } from 'next/cache';

export async function createPost(formData: FormData) {
  const session = await getSessionProfile();
  if (!session || !isStaff(session.profile.role)) throw new Error('Bạn không có quyền đăng bài Hoạt động.');

  const title = String(formData.get('title') || '').trim();
  if (!title) throw new Error('Vui lòng nhập tiêu đề.');
  const count = Number(formData.get('block_count') || 0);

  const admin = createAdminClient();
  const blocks: PostBlock[] = [];
  let firstImageUrl: string | null = null;
  let firstText: string | null = null;

  for (let i = 0; i < count; i++) {
    const type = String(formData.get(`block_${i}_type`) || '');
    if (type === 'text') {
      const text = String(formData.get(`block_${i}_text`) || '').trim();
      if (text) {
        blocks.push({ type: 'text', text });
        if (!firstText) firstText = text;
      }
    } else if (type === 'image') {
      const file = formData.get(`block_${i}_image`) as File | null;
      if (file && file.size > 0) {
        const path = `posts/${Date.now()}-${Math.random().toString(36).slice(2)}-${file.name}`;
        const { error: upErr } = await admin.storage.from('media').upload(path, file, { contentType: file.type });
        if (upErr) throw new Error('Tải ảnh lên thất bại: ' + upErr.message);
        const url = admin.storage.from('media').getPublicUrl(path).data.publicUrl;
        blocks.push({ type: 'image', url });
        if (!firstImageUrl) firstImageUrl = url;
      }
    }
  }
  if (!blocks.length) throw new Error('Vui lòng thêm ít nhất một đoạn văn hoặc một ảnh.');

  const supabase = createClient();
  const { error } = await supabase.from('posts').insert({
    title,
    body: firstText,
    image_url: firstImageUrl,
    blocks,
  });
  if (error) throw new Error(error.message);
  revalidatePath('/');
  revalidatePath('/hoat-dong');
}

export async function deletePost(id: string) {
  const session = await getSessionProfile();
  if (!session || !isAdmin(session.profile.role)) throw new Error('Chỉ admin mới có quyền xoá bài.');
  const supabase = createClient();
  const { error } = await supabase.from('posts').delete().eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/');
  revalidatePath('/hoat-dong');
}
