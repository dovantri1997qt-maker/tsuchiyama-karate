'use server';

import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getSessionProfile } from '@/lib/auth';
import type { PostBlock } from '@/lib/types';
import { revalidatePath } from 'next/cache';
import { sendPushToUsers } from '@/lib/push';
import { waitUntil } from '@vercel/functions';

/** Đăng bài mới lên Bảng tin — bất kỳ tài khoản nào đã đăng nhập (không riêng admin/HLV).
 * Nội dung dạng "blocks" (nhiều đoạn văn/ảnh theo thứ tự kéo-thả), giống trang Hoạt động.
 * Ảnh đã được nén sẵn ở trình duyệt trước khi gửi lên đây (xem NewFeedPostForm.tsx). */
export async function createNewsfeedPost(formData: FormData) {
  const session = await getSessionProfile();
  if (!session) throw new Error('Vui lòng đăng nhập để đăng bài.');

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
        const path = `newsfeed/${Date.now()}-${Math.random().toString(36).slice(2)}-${file.name}`;
        const { error: upErr } = await admin.storage.from('media').upload(path, file, { contentType: file.type });
        if (upErr) throw new Error('Tải ảnh lên thất bại: ' + upErr.message);
        const url = admin.storage.from('media').getPublicUrl(path).data.publicUrl;
        blocks.push({ type: 'image', url });
        if (!firstImageUrl) firstImageUrl = url;
      }
    }
  }
  if (!blocks.length) throw new Error('Vui lòng thêm ít nhất một đoạn văn hoặc một ảnh.');

  // author_id/author_name được trigger set_newsfeed_author() tự gán từ phiên đăng nhập ở server.
  const supabase = createClient();
  const { data: inserted, error } = await supabase
    .from('newsfeed_posts')
    .insert({ title, body: firstText, image_url: firstImageUrl, blocks })
    .select('id')
    .single();
  if (error) throw new Error(error.message);
  revalidatePath('/newsfeed');

  // Báo cho mọi tài khoản khác (trừ người vừa đăng) biết có bài mới trên Bảng tin.
  // Chạy ở "nền" (waitUntil) — không làm chậm việc đăng bài.
  const { data: others } = await admin.from('profiles').select('id').neq('id', session.userId);
  if (others?.length) {
    waitUntil(
      sendPushToUsers(
        others.map((p) => p.id),
        { title: 'Bài viết mới trên Bảng tin', body: title, url: `/newsfeed/${inserted.id}` }
      )
    );
  }
}

/** Xoá bài — RLS chỉ cho phép chủ bài hoặc admin/HLV; người khác sẽ bị chặn ở tầng Supabase. */
export async function deleteNewsfeedPost(id: string) {
  const session = await getSessionProfile();
  if (!session) throw new Error('Vui lòng đăng nhập.');
  const supabase = createClient();
  const { error } = await supabase.from('newsfeed_posts').delete().eq('id', id);
  if (error) throw new Error('Không thể xoá bài này (có thể không phải bài của bạn).');
  revalidatePath('/newsfeed');
}
