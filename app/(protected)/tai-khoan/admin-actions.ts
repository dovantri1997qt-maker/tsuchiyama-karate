'use server';

import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getSessionProfile } from '@/lib/auth';
import { revalidatePath } from 'next/cache';
import type { UserRole } from '@/lib/types';

// Quản trị tài khoản đăng nhập — gộp vào trang Tài khoản của admin (trước đây là trang riêng
// /quan-tri/tai-khoan), chỉ admin mới gọi được các action này.
async function requireAdmin() {
  const session = await getSessionProfile();
  if (!session || session.profile.role !== 'admin') throw new Error('Chỉ admin mới có quyền quản lý tài khoản.');
  return session;
}

export async function createAccount(formData: FormData) {
  await requireAdmin();
  const email = String(formData.get('email') || '').trim();
  const password = String(formData.get('password') || '');
  const role = String(formData.get('role') || 'member') as UserRole;
  const display_name = String(formData.get('display_name') || '').trim();
  const member_id = String(formData.get('member_id') || '') || null;
  if (!email || !password) throw new Error('Vui lòng nhập email và mật khẩu.');
  if (password.length < 6) throw new Error('Mật khẩu cần ít nhất 6 ký tự.');

  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.createUser({
    email, password, email_confirm: true,
  });
  if (error) throw new Error(error.message);

  const { error: upErr } = await admin.from('profiles').update({ role, display_name: display_name || null, member_id }).eq('id', data.user!.id);
  if (upErr) throw new Error(upErr.message);

  revalidatePath('/tai-khoan');
}

export async function updateAccountRole(id: string, role: UserRole, member_id: string | null) {
  await requireAdmin();
  const admin = createAdminClient();
  const { error } = await admin.from('profiles').update({ role, member_id }).eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/tai-khoan');
}

export async function resetPassword(id: string, password: string) {
  await requireAdmin();
  if (password.length < 6) throw new Error('Mật khẩu cần ít nhất 6 ký tự.');
  const admin = createAdminClient();
  const { error } = await admin.auth.admin.updateUserById(id, { password });
  if (error) throw new Error(error.message);
}

export async function deleteAccount(id: string) {
  const session = await requireAdmin();
  if (session.userId === id) throw new Error('Không thể tự xoá tài khoản đang đăng nhập.');
  const admin = createAdminClient();
  const { error } = await admin.auth.admin.deleteUser(id);
  if (error) throw new Error(error.message);
  revalidatePath('/tai-khoan');
}
