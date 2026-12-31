'use server';

import { createClient } from '@/lib/supabase/server';
import { getSessionProfile } from '@/lib/auth';
import { revalidatePath } from 'next/cache';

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

/**
 * Thành viên tự sửa vài thông tin cơ bản trong hồ sơ của chính mình (điện thoại, Facebook, tên phụ
 * huynh, ngày sinh). Chỉ sửa được hồ sơ gắn với tài khoản đang đăng nhập (profiles.member_id) — RLS +
 * trigger ở Supabase chặn thêm nếu lỡ cố sửa cột khác hoặc hồ sơ của người khác.
 */
export async function updateMyMemberInfo(formData: FormData) {
  const session = await getSessionProfile();
  if (!session) throw new Error('Vui lòng đăng nhập.');
  if (!session.profile.member_id) throw new Error('Tài khoản của bạn chưa được liên kết với hồ sơ thành viên — vui lòng nhờ admin/HLV hỗ trợ.');

  const phone = String(formData.get('phone') || '').trim();
  const facebook = String(formData.get('facebook') || '').trim();
  const parent = String(formData.get('parent') || '').trim();
  const dob = String(formData.get('dob') || '').trim();

  const supabase = createClient();
  const { error } = await supabase
    .from('members')
    .update({
      phone: phone || null,
      facebook: facebook || null,
      parent: parent || null,
      dob: dob || null,
    })
    .eq('id', session.profile.member_id);
  if (error) throw new Error(error.message || 'Cập nhật hồ sơ thất bại.');

  revalidatePath('/tai-khoan');
  revalidatePath('/thanh-vien');
  revalidatePath('/ho-so');
}
