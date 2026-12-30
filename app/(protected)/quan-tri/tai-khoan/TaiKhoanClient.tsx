'use client';

import { useState, useTransition } from 'react';
import type { Member, Profile, UserRole } from '@/lib/types';
import { createAccount, updateAccountRole, resetPassword, deleteAccount } from './actions';

const ROLE_LABEL: Record<UserRole, string> = { admin: 'Admin', coach: 'HLV (coach)', member: 'Thành viên' };

export default function TaiKhoanClient({ profiles, members }: { profiles: Profile[]; members: Member[] }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState('');

  function act(fn: () => Promise<any>) {
    start(async () => { setError(''); try { await fn(); } catch (e: any) { setError(e.message); } });
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-extrabold text-lg">Quản trị tài khoản đăng nhập</h1>
      <p className="text-sm text-ink/60 -mt-2">
        Tạo tài khoản (email + mật khẩu) cho từng thành viên/HLV. Mật khẩu có thể đổi lại bất cứ lúc nào bên dưới.
        Nhớ tắt &quot;Enable sign ups&quot; trong Supabase Auth để chỉ admin mới tạo được tài khoản mới (xem README).
      </p>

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
