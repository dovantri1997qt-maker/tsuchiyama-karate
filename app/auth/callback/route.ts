import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// Nhận link xác nhận từ email (đặt lại mật khẩu, đổi email...), đổi "code" lấy phiên đăng nhập rồi chuyển hướng tiếp.
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const next = searchParams.get('next') || '/thanh-vien';

  if (code) {
    const supabase = createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/dang-nhap?loi=lien-ket-khong-hop-le`);
}
