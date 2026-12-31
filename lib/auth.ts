import { createClient } from '@/lib/supabase/server';
import type { Profile } from '@/lib/types';

// Trả về {user, profile} của người đang đăng nhập, hoặc null nếu chưa đăng nhập.
// Dùng ở Server Component / Server Action — KHÔNG tin dữ liệu từ client, luôn đọc lại ở đây.
export async function getSessionProfile(): Promise<{ userId: string; profile: Profile } | null> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();
  if (!profile) return null;
  return { userId: user.id, profile: profile as Profile };
}

export function isStaff(role: string | undefined): boolean {
  return role === 'admin' || role === 'coach';
}

export function isAdmin(role: string | undefined): boolean {
  return role === 'admin';
}
