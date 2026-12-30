'use server';

import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';

export async function signIn(_prevState: { error?: string } | undefined, formData: FormData): Promise<{ error?: string }> {
  const email = String(formData.get('email') || '').trim();
  const password = String(formData.get('password') || '');
  if (!email || !password) return { error: 'Vui lòng nhập đầy đủ email và mật khẩu.' };

  const supabase = createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: 'Email hoặc mật khẩu không đúng.' };

  redirect('/thanh-vien');
}
