'use server';

import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getSessionProfile, isStaff } from '@/lib/auth';
import { youtubeId } from '@/lib/format';
import { revalidatePath } from 'next/cache';

async function requireStaff() {
  const session = await getSessionProfile();
  if (!session || !isStaff(session.profile.role)) throw new Error('Bạn không có quyền thực hiện thao tác này.');
}

export async function addPdfDocument(formData: FormData) {
  await requireStaff();
  const title = String(formData.get('title') || '').trim();
  const note = String(formData.get('note') || '').trim();
  const file = formData.get('file') as File | null;
  if (!title) throw new Error('Vui lòng nhập tên tài liệu.');
  if (!file || !file.size) throw new Error('Vui lòng chọn file PDF.');

  const admin = createAdminClient();
  const path = `documents/${Date.now()}-${Math.random().toString(36).slice(2)}-${file.name}`;
  const { error: upErr } = await admin.storage.from('media').upload(path, file, { contentType: file.type || 'application/pdf' });
  if (upErr) throw new Error('Tải file lên thất bại: ' + upErr.message);
  const file_url = admin.storage.from('media').getPublicUrl(path).data.publicUrl;

  const supabase = createClient();
  const { error } = await supabase.from('documents').insert({ kind: 'pdf', title, file_url, note: note || null });
  if (error) throw new Error(error.message);
  revalidatePath('/tai-lieu');
}

export async function addVideoDocument(formData: FormData) {
  await requireStaff();
  const title = String(formData.get('title') || '').trim();
  const note = String(formData.get('note') || '').trim();
  const youtube_url = String(formData.get('youtube_url') || '').trim();
  if (!title) throw new Error('Vui lòng nhập tên bài quyền.');
  if (!youtube_url || !youtubeId(youtube_url)) throw new Error('Link YouTube không hợp lệ.');

  const supabase = createClient();
  const { error } = await supabase.from('documents').insert({ kind: 'video', title, youtube_url, note: note || null });
  if (error) throw new Error(error.message);
  revalidatePath('/tai-lieu');
}

export async function deleteDocument(id: string, file_url: string | null) {
  await requireStaff();
  if (file_url) {
    const marker = '/object/public/media/';
    const idx = file_url.indexOf(marker);
    if (idx !== -1) {
      const path = decodeURIComponent(file_url.slice(idx + marker.length));
      const admin = createAdminClient();
      await admin.storage.from('media').remove([path]);
    }
  }
  const supabase = createClient();
  const { error } = await supabase.from('documents').delete().eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/tai-lieu');
}
