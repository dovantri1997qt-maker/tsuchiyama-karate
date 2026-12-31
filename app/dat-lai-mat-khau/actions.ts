'use server';

import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

export async function setNewPassword(
  _prevState: { error?: string } | undefined,
  formData: FormData
): Promise<{ error?: string }> {
  const password = String(formData.get('password') || '').trim();
  const confirm = String(formData.get('confirm') || '').trim();

  if (!password || !confirm) return { error: 'Vui lòng nhập đầy đủ các ô.' };
  if (password.length < 6) return { error: 'Mật khẩu cần ít nhất 6 ký tự.' };
  if (password !== confirm) return { error: 'Hai mật khẩu nhập không khớp.' };

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Liên kết đã hết hạn. Vui lòng yêu cầu lại từ trang Quên mật khẩu.' };

  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: error.message || 'Đặt lại mật khẩu thất bại.' };

  redirect('/thanh-vien');
}
