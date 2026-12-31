'use client';

import { useMemo, useState } from 'react';
import type { Member, DuesPriceType } from '@/lib/types';
import { fmtDateVN } from '@/lib/format';
import MemberModal from './MemberModal';

const STATUS_BADGE: Record<string, string> = {
  'Đang tập': 'badge-good', 'Tạm nghỉ': 'badge-warn', 'Về VN': 'badge-info', 'Đã nghỉ': 'badge-muted',
};

type PrintColumn = { key: string; label: string; default: boolean; render: (m: Member, priceTypeLabel: (id: string | null) => string) => React.ReactNode };

const PRINT_COLUMNS: PrintColumn[] = [
  { key: 'code', label: 'Mã', default: true, render: (m) => `#${m.code}` },
  { key: 'name', label: 'Họ tên', default: true, render: (m) => m.name },
  { key: 'belt', label: 'Cấp đai', default: true, render: (m) => m.belt || '—' },
  { key: 'gender', label: 'Giới tính', default: true, render: (m) => m.gender || '—' },
  { key: 'status', label: 'Trạng thái', default: true, render: (m) => m.status },
  { key: 'phone', label: 'Điện thoại', default: true, render: (m) => m.phone || '—' },
  { key: 'facebook', label: 'Facebook', default: false, render: (m) => m.facebook || '—' },
  { key: 'dob', label: 'Ngày sinh', default: false, render: (m) => fmtDateVN(m.dob) },
  { key: 'parent', label: 'Phụ huynh', default: false, render: (m) => m.parent || '—' },
  { key: 'join_date', label: 'Ngày vào', default: false, render: (m) => fmtDateVN(m.join_date) },
  { key: 'leave_date', label: 'Ngày nghỉ', default: false, render: (m) => fmtDateVN(m.leave_date) },
  { key: 'price_type', label: 'Loại đóng quỹ', default: false, render: (m, pt) => pt(m.price_type_id) },
  { key: 'note', label: 'Ghi chú', default: false, render: (m) => m.note || '—' },
  { key: 'achievements', label: 'Thành tích', default: false, render: (m) => m.achievements || '—' },
];

export default function MembersClient({
  members, priceTypes, canEdit, canPrint, accountIdByMemberId, myUserId,
}: {
  members: Member[]; priceTypes: DuesPriceType[]; canEdit: boolean; canPrint: boolean;
  accountIdByMemberId: Record<string, string>; myUserId: string | null;
}) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [editing, setEditing] = useState<Member | Partial<Member> | null | undefined>(undefined);
  const [showPrintOptions, setShowPrintOptions] = useState(false);
  const [printFields, setPrintFields] = useState<Record<string, boolean>>(
    () => Object.fromEntries(PRINT_COLUMNS.map((c) => [c.key, c.default]))
  );
  const priceTypeLabel = (id: string | null) => priceTypes.find((p) => p.id === id)?.label || '—';
  const activePrintColumns = PRINT_COLUMNS.filter((c) => printFields[c.key]);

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
          <div className="flex gap-2 no-print">
            {canPrint && <button className="btn" onClick={() => setShowPrintOptions((v) => !v)}>⚙️ Chọn thông tin in</button>}
            {canPrint && <button className="btn" onClick={() => window.print()}>🖨️ In / Xuất PDF</button>}
            {canEdit && <button className="btn btn-primary" onClick={() => setEditing({})}>+ Thêm thành viên</button>}
          </div>
        </div>
        <div className="flex gap-2 flex-wrap no-print">
          <input className="flex-1 min-w-[160px] rounded-lg border border-black/15 px-3 py-2 text-sm" placeholder="Tìm theo tên…" value={search} onChange={(e) => setSearch(e.target.value)} />
          <select className="rounded-lg border border-black/15 px-3 py-2 text-sm" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">Tất cả trạng thái</option>
            {['Đang tập', 'Tạm nghỉ', 'Về VN', 'Đã nghỉ'].map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        {canPrint && showPrintOptions && (
          <div className="no-print border-t pt-3 flex flex-col gap-2">
            <p className="text-xs text-ink/50">Chọn các thông tin sẽ xuất hiện khi in / xuất PDF:</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-x-3 gap-y-1.5">
              {PRINT_COLUMNS.map((c) => (
                <label key={c.key} className="flex items-center gap-1.5 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={!!printFields[c.key]}
                    onChange={(e) => setPrintFields((f) => ({ ...f, [c.key]: e.target.checked }))}
                  />
                  {c.label}
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 print:hidden">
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

      {/* Bảng chỉ hiện khi in / xuất PDF — gọn gàng hơn lưới ảnh để in trên giấy. Chỉ admin/HLV mới có bảng in theo thông tin đã chọn. */}
      {canPrint && (
        <div className="hidden print:block card">
          <table>
            <thead><tr>{activePrintColumns.map((c) => <th key={c.key}>{c.label}</th>)}</tr></thead>
            <tbody>
              {list.map((m) => (
                <tr key={m.id}>
                  {activePrintColumns.map((c) => <td key={c.key}>{c.render(m, priceTypeLabel)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing !== undefined && (
        <MemberModal
          member={editing}
          priceTypes={priceTypes}
          canEdit={canEdit}
          onClose={() => setEditing(undefined)}
          messageAccountId={editing?.id ? accountIdByMemberId[editing.id] || null : null}
          myUserId={myUserId}
        />
      )}
    </div>
  );
}
