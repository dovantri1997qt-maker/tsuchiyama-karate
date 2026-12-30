'use server';

import { createClient } from '@/lib/supabase/server';
import { getSessionProfile, isStaff } from '@/lib/auth';
import { revalidatePath } from 'next/cache';

export async function addComment(postId: string, formData: FormData) {
  const name = String(formData.get('name') || '').trim();
  const email = String(formData.get('email') || '').trim();
  const content = String(formData.get('content') || '').trim();
  if (!email || !email.includes('@') || !email.includes('.')) {
    throw new Error('Vui lòng nhập email hợp lệ để bình luận.');
  }
  if (!content) throw new Error('Vui lòng nhập nội dung bình luận.');

  const supabase = createClient();
  const { error } = await supabase.from('comments').insert({
    post_id: postId,
    name: name || null,
    email,
    content,
  });
  if (error) throw new Error(error.message);
  revalidatePath('/hoat-dong');
}

export async function deleteComment(id: string) {
  const session = await getSessionProfile();
  if (!session || !isStaff(session.profile.role)) throw new Error('Không có quyền xoá bình luận.');
  const supabase = createClient();
  const { error } = await supabase.from('comments').delete().eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/hoat-dong');
}
