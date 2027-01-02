import Link from 'next/link';
import type { Metadata } from 'next';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getSessionProfile, isAdmin, isStaff } from '@/lib/auth';
import { fmtDateVN } from '@/lib/format';
import { BELT_COLOR, type Member, type DirectMessage, type DmClear, type PublicProfile, type Profile, type Presence } from '@/lib/types';
import { getOnlineAccounts } from '@/app/actions-presence';
import SelfServiceForms from './SelfServiceForms';
import MyProfileForm from './MyProfileForm';
import InboxClient from './InboxClient';
import AdminAccountsPanel from './AdminAccountsPanel';
import NotificationSettings from './NotificationSettings';
import { hasAnyPushSubscription } from './push-actions';

export const dynamic = 'force-dynamic';

// Trang tài khoản cá nhân — nội bộ, không cho Google thu thập.
export const metadata: Metadata = { title: 'Tài khoản', robots: { index: false, follow: false } };

// Xem như "đang hoạt động" nếu còn nhịp (heartbeat) trong 2 phút gần nhất.
const ONLINE_WINDOW_MS = 2 * 60_000;
// Dọn bớt các bản ghi presence quá cũ (không cần cron riêng) mỗi lần admin mở trang Tài khoản.
const STALE_MS = 24 * 60 * 60_000;

export default async function TaiKhoanPage() {
  const session = await getSessionProfile();
  const admin = isAdmin(session!.profile.role);
  const staff = isStaff(session!.profile.role);

  const supabase = createClient();
  const pushEnabled = await hasAnyPushSubscription();

  let myMember: Member | null = null;
  if (!staff && session!.profile.member_id) {
    const { data } = await supabase
      .from('members')
      .select('*')
      .eq('id', session!.profile.member_id)
      .maybeSingle();
    myMember = (data as Member) || null;
  }

  // Gộp luôn "Tin nhắn" vào trang Tài khoản cho gọn menu, thay vì 1 trang riêng.
  // dmClears = các cuộc trò chuyện mình đã tự ẩn (kiểu Zalo/Messenger) — dùng để lọc khỏi danh sách
  // hiển thị; KHÔNG lọc khỏi dmMessages (usage/dung lượng hộp thư vẫn phải tính đủ mọi tin nhắn thật).
  const [{ data: dmMessages }, { data: dmContacts }, { data: dmClears }] = await Promise.all([
    supabase
      .from('direct_messages')
      .select('*')
      .or(`sender_id.eq.${session!.userId},recipient_id.eq.${session!.userId}`)
      .order('created_at', { ascending: false }),
    supabase.from('profiles_public').select('*').neq('id', session!.userId).order('display_name'),
    supabase.from('dm_clears').select('other_user_id, cleared_before').eq('user_id', session!.userId),
  ]);

  // Quản trị tài khoản đăng nhập — gộp vào cuối trang này, chỉ fetch khi là admin.
  let adminAccountsData: { profiles: Profile[]; members: Member[]; presence: Presence[]; initialOnlineAccounts: Awaited<ReturnType<typeof getOnlineAccounts>> } | null = null;
  if (admin) {
    const adminClient = createAdminClient();
    const now = Date.now();
    await adminClient.from('presence').delete().lt('last_seen', new Date(now - STALE_MS).toISOString());
    const [{ data: allProfiles }, { data: allMembers }, { data: presenceRows }, initialOnlineAccounts] = await Promise.all([
      adminClient.from('profiles').select('*').order('created_at'),
      supabase.from('members').select('*').order('code'),
      adminClient.from('presence').select('*').gte('last_seen', new Date(now - ONLINE_WINDOW_MS).toISOString()).order('last_seen', { ascending: false }),
      getOnlineAccounts(),
    ]);
    adminAccountsData = {
      profiles: (allProfiles as Profile[]) || [],
      members: (allMembers as Member[]) || [],
      presence: (presenceRows as Presence[]) || [],
      initialOnlineAccounts,
    };
  }

  return (
    <div className="flex flex-col gap-5 max-w-2xl">
      <div>
        <h1 className="font-extrabold text-xl">Tài khoản</h1>
        <p className="text-sm text-ink/60">
          Xin chào, <b>{session!.profile.display_name || session!.profile.email || 'bạn'}</b> ·{' '}
          {admin ? 'Quản trị viên' : staff ? 'Huấn luyện viên' : 'Thành viên'}
        </p>
      </div>

      <NotificationSettings initiallyOn={pushEnabled} />

      <section className="card flex flex-col gap-3">
        <InboxClient
          myUserId={session!.userId}
          messages={(dmMessages as DirectMessage[] | null) || []}
          contacts={(dmContacts as PublicProfile[] | null) || []}
          clears={(dmClears as DmClear[] | null) || []}
        />
      </section>

      {admin && (
        <section className="card flex flex-col gap-2">
          <h2 className="font-bold">Quyền quản trị đầy đủ</h2>
          <p className="text-sm text-ink/60 -mt-1">
            Bạn có toàn quyền chỉnh sửa trên toàn bộ website.
          </p>
          <div className="flex flex-wrap gap-2 mt-1">
            <Link href="/quan-tri/noi-dung" className="btn btn-sm btn-primary">Trang chủ / Giới thiệu</Link>
            <Link href="/lich-tap" className="btn btn-sm">Lịch tập</Link>
            <Link href="/tai-lieu" className="btn btn-sm">Tài liệu &amp; Bài quyền</Link>
            <Link href="/hoat-dong" className="btn btn-sm">Hoạt động</Link>
            <Link href="/quan-tri/dang-ky" className="btn btn-sm">Đăng ký mới</Link>
            <Link href="/quy" className="btn btn-sm">Quỹ</Link>
            <Link href="/thanh-vien" className="btn btn-sm">Hồ sơ thành viên</Link>
            <Link href="/quan-tri/logo" className="btn btn-sm">🖼️ Đổi logo app</Link>
          </div>
        </section>
      )}

      {!admin && staff && (
        <section className="card flex flex-col gap-2">
          <h2 className="font-bold">Quyền chỉnh sửa của bạn (Huấn luyện viên)</h2>
          <div className="flex flex-wrap gap-2 mt-1">
            <Link href="/quan-tri/noi-dung" className="btn btn-sm btn-primary">Trang chủ / Giới thiệu</Link>
            <Link href="/lich-tap" className="btn btn-sm">Lịch tập</Link>
            <Link href="/tai-lieu" className="btn btn-sm">Tài liệu &amp; Bài quyền</Link>
            <Link href="/hoat-dong" className="btn btn-sm">Hoạt động (đăng bài)</Link>
            <Link href="/quan-tri/dang-ky" className="btn btn-sm">Xem đăng ký mới</Link>
          </div>
          <p className="text-xs text-ink/50 mt-1">
            Bạn không có quyền chỉnh sửa Quỹ, Thành viên, xoá bài Hoạt động hoặc xoá Đăng ký mới — liên hệ admin
            nếu cần.
          </p>
        </section>
      )}

      {!staff && (
        <section className="card flex flex-col gap-2">
          <h2 className="font-bold">Hồ sơ của bạn</h2>
          {myMember ? (
            <>
              <div className="flex gap-3 items-start">
                {myMember.photo_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={myMember.photo_url}
                    alt=""
                    className="w-16 h-16 rounded-xl object-cover flex-none border border-black/10"
                  />
                )}
                <div className="text-sm flex flex-col gap-1">
                  <div className="font-bold">
                    {myMember.name} <span className="text-ink/40 font-normal">#{myMember.code}</span>
                  </div>
                  {myMember.belt && (
                    <span
                      className="badge w-fit"
                      style={{ background: BELT_COLOR[myMember.belt] || '#eee', color: '#fff' }}
                    >
                      {myMember.belt}
                    </span>
                  )}
                  <span>Ngày vào CLB: {fmtDateVN(myMember.join_date)}</span>
                  <span>Trạng thái: {myMember.status}</span>
                </div>
              </div>
              <MyProfileForm member={myMember} />
            </>
          ) : (
            <p className="text-sm text-ink/50">
              Hồ sơ của bạn chưa được liên kết với tài khoản này. Vui lòng liên hệ admin/HLV để được hỗ trợ.
            </p>
          )}
        </section>
      )}

      <SelfServiceForms currentEmail={session!.profile.email || ''} />

      {admin && adminAccountsData && (
        <AdminAccountsPanel
          profiles={adminAccountsData.profiles}
          members={adminAccountsData.members}
          presence={adminAccountsData.presence}
          initialOnlineAccounts={adminAccountsData.initialOnlineAccounts}
        />
      )}
    </div>
  );
}
