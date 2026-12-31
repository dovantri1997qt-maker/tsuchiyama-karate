'use server';

import { createClient } from '@/lib/supabase/server';
import { getSessionProfile } from '@/lib/auth';

export async function changeMyPassword(oldPassword: string, newPassword: string) {
  const session = await getSessionProfile();
  if (!session) throw new Error('Vui lòng đăng nhập.');

  const oldPw = (oldPassword || '').trim();
  const newPw = (newPassword || '').trim();
  if (!oldPw || !newPw) throw new Error('Vui lòng nhập đầy đủ mật khẩu cũ và mật khẩu mới.');
  if (newPw.length < 6) throw new Error('Mật khẩu mới cần ít nhất 6 ký tự.');

  const email = session.profile.email;
  if (!email) throw new Error('Tài khoản chưa có email đăng nhập nên không thể xác minh mật khẩu cũ.');

  const supabase = createClient();

  // Xác minh mật khẩu cũ bằng cách thử đăng nhập lại.
  const { error: verifyError } = await supabase.auth.signInWithPassword({ email, password: oldPw });
  if (verifyError) throw new Error('Mật khẩu cũ không đúng.');

  const { error } = await supabase.auth.updateUser({ password: newPw });
  if (error) throw new Error(error.message || 'Đổi mật khẩu thất bại.');
}

export async function changeMyEmail(newEmail: string) {
  const session = await getSessionProfile();
  if (!session) throw new Error('Vui lòng đăng nhập.');

  const email = (newEmail || '').trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Vui lòng nhập một địa chỉ email hợp lệ.');
  }
  if (session.profile.email && email === session.profile.email.toLowerCase()) {
    throw new Error('Đây đã là email hiện tại của bạn.');
  }

  const supabase = createClient();
  const { error } = await supabase.auth.updateUser({ email });
  if (error) throw new Error(error.message || 'Đổi email thất bại.');
}
