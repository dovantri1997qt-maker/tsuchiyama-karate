'use server';

import { createAdminClient } from '@/lib/supabase/admin';
import { getSessionProfile, isAdmin } from '@/lib/auth';
import { revalidatePath } from 'next/cache';

// HLV chỉ được xem danh sách đăng ký mới — chỉ admin mới được xoá.
async function requireAdmin() {
  const session = await getSessionProfile();
  if (!session || !isAdmin(session.profile.role)) throw new Error('Chỉ admin mới có quyền xoá đăng ký.');
}

export async function deleteRegistration(id: string) {
  await requireAdmin();
  const admin = createAdminClient();
  const { error } = await admin.from('registrations').delete().eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/quan-tri/dang-ky');
}
