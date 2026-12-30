'use client';

import { useMemo, useState } from 'react';
import type { Member, DuesPriceType } from '@/lib/types';
import MemberModal from './MemberModal';

const STATUS_BADGE: Record<string, string> = {
  'Đang tập': 'badge-good', 'Tạm nghỉ': 'badge-warn', 'Về VN': 'badge-info', 'Đã nghỉ': 'badge-muted',
};

export default function MembersClient({
  members, priceTypes, canEdit,
}: { members: Member[]; priceTypes: DuesPriceType[]; canEdit: boolean }) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [editing, setEditing] = useState<Member | Partial<Member> | null | undefined>(undefined);

  const list = useMemo(() => {
    let l = members;
    if (filter !== 'all') l = l.filter((m) => m.status === filter);
    if (search.trim()) l = l.filter((m) => m.name.toLowerCase().includes(search.trim().toLowerCase()));
    return [...l].sort((a, b) => a.code.localeCompare(b.code));
  }, [members, search, filter]);

  const active = members.filter((m) => m.status !== 'Đã nghỉ');
  const nam = active.filter((m) => m.gender === 'Nam').length;
  const nu = active.filter((m) => m.gender === 'Nữ').length;

  return (
    <div className="flex flex-col gap-4">
      <div className="card flex flex-col gap-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h1 className="font-extrabold text-lg">Danh sách thành viên</h1>
            <p className="text-xs text-ink/50">Tổng: <b>{active.length}</b> · Nam: <b>{nam}</b> · Nữ: <b>{nu}</b></p>
          </div>
          {canEdit && <button className="btn btn-primary" onClick={() => setEditing({})}>+ Thêm thành viên</button>}
        </div>
        <div className="flex gap-2 flex-wrap">
          <input className="flex-1 min-w-[160px] rounded-lg border border-black/15 px-3 py-2 text-sm" placeholder="Tìm theo tên…" value={search} onChange={(e) => setSearch(e.target.value)} />
          <select className="rounded-lg border border-black/15 px-3 py-2 text-sm" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">Tất cả trạng thái</option>
            {['Đang tập', 'Tạm nghỉ', 'Về VN', 'Đã nghỉ'].map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
        {list.map((m) => (
          <button
            key={m.id}
            onClick={() => setEditing(m)}
            className={`card text-left flex flex-col gap-1.5 hover:-translate-y-0.5 transition ${m.status === 'Đã nghỉ' ? 'opacity-50' : ''}`}
          >
            <div className="aspect-square rounded-lg bg-black/5 flex items-center justify-center overflow-hidden font-extrabold text-2xl text-ink/40">
              {m.photo_url ? <img src={m.photo_url} alt="" className="w-full h-full object-cover" /> : (m.name[0] || '?')}
            </div>
            <div className="font-bold text-sm leading-tight">{m.name}</div>
            <div className="text-[11px] text-ink/40 font-semibold">#{m.code}</div>
            <span className={`badge ${STATUS_BADGE[m.status] || 'badge-muted'} w-fit`}>{m.status}</span>
          </button>
        ))}
        {!list.length && <p className="col-span-full text-center text-ink/50 py-8">Không có thành viên nào khớp.</p>}
      </div>

      {editing !== undefined && <MemberModal member={editing} priceTypes={priceTypes} onClose={() => setEditing(undefined)} />}
    </div>
  );
}
