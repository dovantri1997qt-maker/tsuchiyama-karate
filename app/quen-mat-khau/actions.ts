'use server';

import { createClient } from '@/lib/supabase/server';
import { SITE_URL } from '@/lib/site';

export async function requestPasswordReset(
  _prevState: { ok?: boolean; error?: string } | undefined,
  formData: FormData
): Promise<{ ok?: boolean; error?: string }> {
  const email = String(formData.get('email') || '').trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: 'Vui lòng nhập một địa chỉ email hợp lệ.' };
  }

  const supabase = createClient();
  // Không để lộ việc email có tồn tại hay không — luôn trả về thông báo giống nhau.
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${SITE_URL}/auth/callback?next=/dat-lai-mat-khau`,
  });

  return { ok: true };
}
