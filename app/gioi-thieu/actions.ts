'use server';

import { createAdminClient } from '@/lib/supabase/admin';

export async function submitRegistration(formData: FormData) {
  const full_name = String(formData.get('full_name') || '').trim();
  const dob = String(formData.get('dob') || '').trim();
  const phone = String(formData.get('phone') || '').trim();
  const email = String(formData.get('email') || '').trim();

  if (!full_name) throw new Error('Vui lòng nhập họ và tên.');
  if (!phone) throw new Error('Vui lòng nhập số điện thoại liên hệ.');

  const admin = createAdminClient();
  const { error } = await admin.from('registrations').insert({
    full_name,
    dob: dob || null,
    phone,
    email: email || null,
  });
  if (error) throw new Error(error.message);
}
