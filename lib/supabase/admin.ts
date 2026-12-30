import 'server-only';
import { createClient as createSupabaseClient } from '@supabase/supabase-js';

// CHỈ import file này trong code chạy trên server (route handlers, server actions).
// Dùng SUPABASE_SERVICE_ROLE_KEY — bỏ qua mọi luật RLS, có toàn quyền trên dữ liệu.
// `import 'server-only'` ở trên khiến bản build báo lỗi ngay nếu lỡ import từ client component.
export function createAdminClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}
