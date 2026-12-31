'use client';

import { useState, useTransition } from 'react';
import type { Member } from '@/lib/types';
import { updateMyMemberInfo } from './actions';

/** Form cho thành viên tự sửa vài thông tin cơ bản của chính mình — các trường khác (tên, đai, trạng
 * thái…) chỉ admin/HLV mới sửa được ở trang Thành viên, nên không đưa vào đây. */
export default function MyProfileForm({ member }: { member: Member }) {
  const [pending, start] = useTransition();
  const [phone, setPhone] = useState(member.phone || '');
  const [facebook, setFacebook] = useState(member.facebook || '');
  const [parent, setParent] = useState(member.parent || '');
  const [dob, setDob] = useState(member.dob || '');
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  function save() {
    setError('');
    setSaved(false);
    start(async () => {
      try {
        const fd = new FormData();
        fd.append('phone', phone);
        fd.append('facebook', facebook);
        fd.append('parent', parent);
        fd.append('dob', dob);
        await updateMyMemberInfo(fd);
        setSaved(true);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Cập nhật thất bại.');
      }
    });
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
        {saved && !pending && <span className="text-xs text-good font-semibold">Đã lưu ✓</span>}
      </div>
      {error && <p className="text-xs text-danger font-semibold">{error}</p>}
    </div>
  );
}
