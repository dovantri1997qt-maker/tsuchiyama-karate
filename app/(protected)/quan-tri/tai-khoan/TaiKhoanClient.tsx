'use client';

import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import type { Member, Profile, Presence, UserRole, OnlineAccount } from '@/lib/types';
import { createAccount, updateAccountRole, resetPassword, deleteAccount } from './actions';
import OnlineBadge from '@/components/OnlineBadge';

const ROLE_LABEL: Record<UserRole, string> = { admin: 'Admin', coach: 'HLV (coach)', member: 'Thành viên' };

const PATH_LABEL: Record<string, string> = {
  '/': 'Trang chủ', '/gioi-thieu': 'Giới thiệu', '/ho-so': 'Hồ sơ', '/lich-tap': 'Lịch tập',
  '/hoat-dong': 'Hoạt động', '/tai-lieu': 'Tài liệu & Bài quyền', '/chat': 'Chat', '/thanh-vien': 'Thành viên',
  '/sinh-nhat': 'Sinh nhật', '/quy': 'Quỹ', '/tai-khoan': 'Tài khoản', '/dang-nhap': 'Đăng nhập',
};
function pathLabel(path: string | null): string {
  if (!path) return '—';
  return PATH_LABEL[path] || (path.startsWith('/quan-tri') ? 'Quản trị' : path);
}

function timeAgoVN(iso: string): string {
  const diffSec = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 45) return 'vừa xong';
  if (diffSec < 3600) return `${Math.round(diffSec / 60)} phút trước`;
  return `${Math.round(diffSec / 3600)} giờ trước`;
}

export default function TaiKhoanClient({
  profiles, members, presence, initialOnlineAccounts,
}: { profiles: Profile[]; members: Member[]; presence: Presence[]; initialOnlineAccounts: OnlineAccount[] }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState('');
  const router = useRouter();

  // Tự làm mới trang sau mỗi 15s để danh sách "đang hoạt động" luôn cập nhật mà không cần F5 tay.
  useEffect(() => {
    const id = setInterval(() => router.refresh(), 15_000);
    return () => clearInterval(id);
  }, [router]);

  function act(fn: () => Promise<any>) {
    start(async () => { setError(''); try { await fn(); } catch (e: any) { setError(e.message); } });
  }

  // 1 người có thể mở nhiều tab — gộp lại, chỉ giữ lần hoạt động gần nhất của mỗi tài khoản.
  const latestByUser = new Map<string, Presence>();
  let anonCount = 0;
  presence.forEach((p) => {
    if (!p.user_id) { anonCount++; return; }
    const existing = latestByUser.get(p.user_id);
    if (!existing || existing.last_seen < p.last_seen) latestByUser.set(p.user_id, p);
  });
  const onlineAccounts = Array.from(latestByUser.values()).sort((a, b) => (a.last_seen < b.last_seen ? 1 : -1));

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-extrabold text-lg">Quản trị tài khoản đăng nhập</h1>
      <p className="text-sm text-ink/60 -mt-2">
        Tạo tài khoản (email + mật khẩu) cho từng thành viên/HLV. Mật khẩu có thể đổi lại bất cứ lúc nào bên dưới.
        Nhớ tắt &quot;Enable sign ups&quot; trong Supabase Auth để chỉ admin mới tạo được tài khoản mới (xem README).
      </p>

      <div className="card flex flex-col gap-2">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="font-bold text-sm">🟢 Đang hoạt động (2 phút gần nhất)</h2>
            <OnlineBadge initialOnlineAccounts={initialOnlineAccounts} />
          </div>
          <span className="text-xs text-ink/50">
            {onlineAccounts.length} tài khoản · {anonCount} khách ẩn danh đang xem trang
          </span>
        </div>
        {onlineAccounts.length ? (
          <div className="overflow-x-auto">
            <table>
              <thead><tr><th>Tên</th><th>Vai trò</th><th>Đang xem</th><th>Hoạt động</th></tr></thead>
              <tbody>
                {onlineAccounts.map((p) => (
                  <tr key={p.user_id}>
                    <td className="font-semibold">{p.display_name || '—'}</td>
                    <td>{p.role ? ROLE_LABEL[p.role as UserRole] || p.role : '—'}</td>
                    <td>{pathLabel(p.path)}</td>
                    <td className="text-ink/60">{timeAgoVN(p.last_seen)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-xs text-ink/50">Hiện không có tài khoản nào đang hoạt động.</p>
        )}
      </div>

      <div className="card">
        <h2 className="font-bold text-sm mb-2">+ Tạo tài khoản mới</h2>
        <form
          id="create-acc"
          action={(fd) => act(async () => { await createAccount(fd); (document.getElementById('create-acc') as HTMLFormElement)?.reset(); })}
          className="grid sm:grid-cols-5 gap-2 items-end"
        >
          <label className="field text-xs">Email*<input name="email" type="email" required /></label>
          <label className="field text-xs">Mật khẩu*<input name="password" type="text" required minLength={6} /></label>
          <label className="field text-xs">Tên hiển thị<input name="display_name" /></label>
          <label className="field text-xs">Vai trò
            <select name="role" defaultValue="member">
              <option value="member">Thành viên</option>
              <option value="coach">HLV (coach)</option>
              <option value="admin">Admin</option>
            </select>
          </label>
          <label className="field text-xs">Gắn với thành viên
            <select name="member_id" defaultValue="">
              <option value="">— không —</option>
              {members.map((m) => <option key={m.id} value={m.id}>#{m.code} {m.name}</option>)}
            </select>
          </label>
          <button className="btn btn-primary" disabled={pending}>Tạo tài khoản</button>
        </form>
        {error && <p className="text-sm text-danger font-semibold mt-2">{error}</p>}
      </div>

      <div className="card overflow-x-auto">
        <table>
          <thead><tr><th>Email</th><th>Tên</th><th>Vai trò</th><th>Thành viên</th><th>Đổi mật khẩu</th><th></th></tr></thead>
          <tbody>
            {profiles.map((p) => (
              <AccountRow key={p.id} p={p} members={members} pending={pending} act={act} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AccountRow({ p, members, pending, act }: { p: Profile; members: Member[]; pending: boolean; act: (fn: () => Promise<any>) => void }) {
  const [role, setRole] = useState<UserRole>(p.role);
  const [memberId, setMemberId] = useState(p.member_id || '');
  const [pw, setPw] = useState('');
  return (
    <tr>
      <td>{p.email}</td>
      <td>{p.display_name || '—'}</td>
      <td>
        <select className="rounded border border-black/15 px-1.5 py-1 text-xs" value={role}
          onChange={(e) => { const v = e.target.value as UserRole; setRole(v); act(() => updateAccountRole(p.id, v, memberId || null)); }}>
          {(['admin', 'coach', 'member'] as UserRole[]).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
        </select>
      </td>
      <td>
        <select className="rounded border border-black/15 px-1.5 py-1 text-xs" value={memberId}
          onChange={(e) => { setMemberId(e.target.value); act(() => updateAccountRole(p.id, role, e.target.value || null)); }}>
          <option value="">— không —</option>
          {members.map((m) => <option key={m.id} value={m.id}>#{m.code} {m.name}</option>)}
        </select>
      </td>
      <td className="flex gap-1 items-center">
        <input className="rounded border border-black/15 px-1.5 py-1 text-xs w-28" placeholder="mật khẩu mới" value={pw} onChange={(e) => setPw(e.target.value)} />
        <button className="btn btn-sm" disabled={pending || pw.length < 6} onClick={() => act(async () => { await resetPassword(p.id, pw); setPw(''); alert('Đã đổi mật khẩu.'); })}>Đổi</button>
      </td>
      <td>
        <button className="btn btn-sm btn-danger" disabled={pending} onClick={() => act(async () => { if (confirm(`Xoá tài khoản ${p.email}?`)) await deleteAccount(p.id); })}>Xoá</button>
      </td>
    </tr>
  );
}
