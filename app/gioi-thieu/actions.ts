'use server';

import { createAdminClient } from '@/lib/supabase/admin';

export async function submitRegistration(formData: FormData) {
  const full_name = String(formData.get('full_name') || '').trim();
  const dob = String(formData.get('dob') || '').trim();
  const phone = String(formData.get('phone') || '').trim();
  const email = String(formData.get('email') || '').trim();
  const facebook = String(formData.get('facebook') || '').trim();

  if (!full_name) throw new Error('Vui lòng nhập họ và tên.');
  if (!phone && !email && !facebook) {
    throw new Error('Vui lòng cung cấp ít nhất một cách liên hệ: số điện thoại, email hoặc link Facebook.');
  }

  const admin = createAdminClient();
  const { error } = await admin.from('registrations').insert({
    full_name,
    dob: dob || null,
    phone: phone || null,
    email: email || null,
    facebook: facebook || null,
  });
  if (error) throw new Error(error.message);
}
