import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { getSessionProfile, isStaff, isAdmin } from '@/lib/auth';
import { getUnreadDmCount } from '@/app/(protected)/tin-nhan/actions';
import DmUnreadBadge from './DmUnreadBadge';

export default async function TopNav() {
  const supabase = createClient();
  const [{ data: brandRow }, session] = await Promise.all([
    supabase.from('site_content').select('value').eq('key', 'brand').maybeSingle(),
    getSessionProfile(),
  ]);
  const brand: { logo_url?: string | null; name?: string; tagline?: string } = brandRow?.value || {};
  const staff = isStaff(session?.profile.role);
  const admin = isAdmin(session?.profile.role);
  const unreadDm = session ? await getUnreadDmCount() : 0;

  return (
    <header className="bg-navy text-white no-print">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-4 flex-wrap">
        <Link href="/" className="flex items-center gap-2.5 mr-auto">
          {brand.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={brand.logo_url} alt="" className="w-9 h-9 rounded-lg object-cover flex-none" />
          ) : (
            <span className="w-9 h-9 rounded-lg bg-gold text-[#1a1200] flex items-center justify-center font-extrabold text-sm flex-none">空手</span>
          )}
          <span className="leading-tight">
            <span className="block font-extrabold text-[15px]">{brand.name || 'Tsuchiyama Karate'}</span>
            <span className="block text-[11px] opacity-75">{brand.tagline || 'Võ đường & câu lạc bộ'}</span>
          </span>
        </Link>
        <nav className="flex items-center gap-1 flex-wrap text-sm font-semibold">
          <Link href="/" className="px-3 py-2 rounded-full hover:bg-white/10">Trang chủ</Link>
          <Link href="/gioi-thieu" className="px-3 py-2 rounded-full hover:bg-white/10">Giới thiệu</Link>
          <Link href="/ho-so" className="px-3 py-2 rounded-full hover:bg-white/10">Hồ sơ</Link>
          <Link href="/lich-tap" className="px-3 py-2 rounded-full hover:bg-white/10">Lịch tập</Link>
          <Link href="/hoat-dong" className="px-3 py-2 rounded-full hover:bg-white/10">Hoạt động</Link>
          <Link href="/newsfeed" className="px-3 py-2 rounded-full hover:bg-white/10">Bảng tin</Link>
          <Link href="/tai-lieu" className="px-3 py-2 rounded-full hover:bg-white/10">Tài liệu &amp; Bài quyền</Link>
          {session && (
            <>
              <Link href="/chat" className="px-3 py-2 rounded-full hover:bg-white/10">💬 Chat</Link>
              <Link href="/tin-nhan" className="px-3 py-2 rounded-full hover:bg-white/10 flex items-center">
                ✉️ Tin nhắn
                <DmUnreadBadge initialCount={unreadDm} />
              </Link>
              <Link href="/thanh-vien" className="px-3 py-2 rounded-full hover:bg-white/10">Thành viên</Link>
              <Link href="/sinh-nhat" className="px-3 py-2 rounded-full hover:bg-white/10">Sinh nhật</Link>
              <Link href="/quy" className="px-3 py-2 rounded-full hover:bg-white/10">Quỹ</Link>
              <Link href="/tai-khoan" className="px-3 py-2 rounded-full hover:bg-white/10">Tài khoản</Link>
              {admin && <Link href="/quan-tri/tai-khoan" className="px-3 py-2 rounded-full hover:bg-white/10">Quản trị</Link>}
              {staff && <Link href="/quan-tri/dang-ky" className="px-3 py-2 rounded-full hover:bg-white/10">Đăng ký mới</Link>}
            </>
          )}
        </nav>
        <div className="text-sm">
          {session ? (
            <form action="/dang-xuat" method="post">
              <button className="px-3 py-2 rounded-full bg-white/10 hover:bg-white/20 font-semibold" type="submit">
                {session.profile.display_name || session.profile.email} · Đăng xuất
              </button>
            </form>
          ) : (
            <Link href="/dang-nhap" className="px-4 py-2 rounded-full bg-gold text-[#1a1200] font-bold hover:brightness-95">
              Đăng nhập
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
