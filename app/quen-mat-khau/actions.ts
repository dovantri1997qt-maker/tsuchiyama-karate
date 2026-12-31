'use server';

import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

export type RequestState = { ok?: boolean; email?: string; error?: string };
export type ConfirmState = { error?: string };

// Bước 1: gửi email chứa mã xác nhận 6 số (KHÔNG dùng link, để tránh bị trình quét email/antivirus
// tự mở link và "dùng mất" mã xác nhận trước khi người dùng thật kịp bấm — lỗi "liên kết hết hạn").
export async function requestPasswordReset(_prevState: RequestState | undefined, formData: FormData): Promise<RequestState> {
  const email = String(formData.get('email') || '').trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: 'Vui lòng nhập một địa chỉ email hợp lệ.' };
  }

  const supabase = createClient();
  // Không để lộ việc email có tồn tại hay không — luôn trả về thành công.
  await supabase.auth.resetPasswordForEmail(email);

  return { ok: true, email };
}

// Bước 2: xác nhận mã 6 số + đặt mật khẩu mới.
export async function confirmPasswordReset(_prevState: ConfirmState | undefined, formData: FormData): Promise<ConfirmState> {
  const email = String(formData.get('email') || '').trim().toLowerCase();
  const token = String(formData.get('token') || '').trim();
  const password = String(formData.get('password') || '').trim();
  const confirm = String(formData.get('confirm') || '').trim();

  if (!email || !token) return { error: 'Thiếu thông tin, vui lòng quay lại bước nhập email.' };
  if (!password || !confirm) return { error: 'Vui lòng nhập mật khẩu mới.' };
  if (password.length < 6) return { error: 'Mật khẩu cần ít nhất 6 ký tự.' };
  if (password !== confirm) return { error: 'Hai mật khẩu nhập không khớp.' };

  const supabase = createClient();
  const { error: verifyError } = await supabase.auth.verifyOtp({ email, token, type: 'recovery' });
  if (verifyError) {
    return { error: 'Mã xác nhận không đúng hoặc đã hết hạn. Vui lòng bấm "Gửi lại mã" và thử lại.' };
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    // Mã đã được dùng (xác thực thành công) nên dù bước này thất bại, mã cũ không dùng lại được nữa.
    if (error.code === 'same_password') {
      return {
        error:
          'Mật khẩu mới phải khác mật khẩu hiện tại. Mã xác nhận đã được dùng nên vui lòng bấm "Gửi lại từ đầu" để lấy mã mới, rồi nhập một mật khẩu khác.',
      };
    }
    return {
      error:
        (error.message || 'Đặt mật khẩu thất bại.') +
        ' Mã xác nhận đã được dùng, vui lòng bấm "Gửi lại từ đầu" để lấy mã mới.',
    };
  }

  redirect('/thanh-vien');
}
