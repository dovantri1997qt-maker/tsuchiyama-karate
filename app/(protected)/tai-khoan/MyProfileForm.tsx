'use client';

import { useState, useTransition } from 'react';
import type { Member } from '@/lib/types';
import { fmtDateVN } from '@/lib/format';
import { updateMyMemberInfo } from './actions';

/** Thông tin thành viên tự quản lý — mặc định chỉ HIỂN THỊ, bấm "Chỉnh sửa thông tin" mới hiện
 * form để sửa. Các trường khác (tên, đai, trạng thái…) chỉ admin/HLV mới sửa được ở trang Thành
 * viên, nên không đưa vào đây. */
export default function MyProfileForm({ member }: { member: Member }) {
  const [editing, setEditing] = useState(false);
  const [pending, start] = useTransition();
  const [phone, setPhone] = useState(member.phone || '');
  const [facebook, setFacebook] = useState(member.facebook || '');
  const [parent, setParent] = useState(member.parent || '');
  const [dob, setDob] = useState(member.dob || '');
  const [error, setError] = useState('');

  function startEdit() {
    setPhone(member.phone || '');
    setFacebook(member.facebook || '');
    setParent(member.parent || '');
    setDob(member.dob || '');
    setError('');
    setEditing(true);
  }

  function save() {
    setError('');
    start(async () => {
      try {
        const fd = new FormData();
        fd.append('phone', phone);
        fd.append('facebook', facebook);
        fd.append('parent', parent);
        fd.append('dob', dob);
        await updateMyMemberInfo(fd);
        setEditing(false);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Cập nhật thất bại.');
      }
    });
  }

  if (!editing) {
    return (
      <div className="border-t pt-3 flex flex-col gap-2">
        <div className="grid sm:grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
          <div><span className="text-ink/40">Điện thoại liên hệ: </span>{member.phone || '—'}</div>
          <div><span className="text-ink/40">Facebook: </span>{member.facebook || '—'}</div>
          <div><span className="text-ink/40">Tên phụ huynh: </span>{member.parent || '—'}</div>
          <div><span className="text-ink/40">Ngày sinh: </span>{fmtDateVN(member.dob)}</div>
        </div>
        <button className="btn btn-sm w-fit" onClick={startEdit}>✏️ Chỉnh sửa thông tin</button>
      </div>
    );
  }

  return (
    <div className="border-t pt-3 flex flex-col gap-2">
      <p className="text-xs text-ink/50">Bạn có thể tự cập nhật các thông tin dưới đây. Các thông tin khác (tên, cấp đai, trạng thái…) vui lòng nhờ admin/HLV sửa giúp.</p>
      <div className="grid sm:grid-cols-2 gap-2">
        <label className="field text-xs">Điện thoại liên hệ
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="vd: 090-1234-5678" />
        </label>
        <label className="field text-xs">Facebook
          <input value={facebook} onChange={(e) => setFacebook(e.target.value)} placeholder="Link hoặc tên Facebook" />
        </label>
        <label className="field text-xs">Tên phụ huynh
          <input value={parent} onChange={(e) => setParent(e.target.value)} />
        </label>
        <label className="field text-xs">Ngày sinh
          <input type="date" value={dob} onChange={(e) => setDob(e.target.value)} />
        </label>
      </div>
      <div className="flex items-center gap-2">
        <button className="btn btn-primary btn-sm w-fit" disabled={pending} onClick={save}>
          {pending ? 'Đang lưu…' : 'Lưu thông tin'}
        </button>
        <button type="button" className="btn btn-sm w-fit" disabled={pending} onClick={() => setEditing(false)}>
          Hủy
        </button>
      </div>
      {error && <p className="text-xs text-danger font-semibold">{error}</p>}
    </div>
  );
}
