'use server';

import { createAdminClient } from '@/lib/supabase/admin';
import { getSessionProfile, isStaff } from '@/lib/auth';
import { revalidatePath } from 'next/cache';

async function requireStaff() {
  const session = await getSessionProfile();
  if (!session || !isStaff(session.profile.role)) throw new Error('Không có quyền truy cập.');
}

export async function deleteRegistration(id: string) {
  await requireStaff();
  const admin = createAdminClient();
  const { error } = await admin.from('registrations').delete().eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/quan-tri/dang-ky');
}
