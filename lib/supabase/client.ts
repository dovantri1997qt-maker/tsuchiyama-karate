'use client';

import { createBrowserClient } from '@supabase/ssr';

// Dùng trong Client Component. Tôn trọng RLS (quyền theo người đăng nhập hiện tại).
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
