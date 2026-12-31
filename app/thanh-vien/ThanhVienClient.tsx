'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import type { Member, Due, DueSymbol, DuesPriceType } from '@/lib/types';
import { ageFrom, fmtDateVN, nextBirthday } from '@/lib/format';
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

/** Trang "Hồ sơ thành viên" gộp 2 trang cũ: khung Hồ sơ (xem phóng lớn 1 người, có Quỹ năm) ở
 * trên, Danh sách thành viên (lưới ảnh, tìm kiếm/lọc) ở dưới — bấm vào 1 thẻ trong danh sách sẽ
 * phóng lớn hồ sơ người đó lên khung trên cùng. */
export default function ThanhVienClient({
  members, dues, years, dueSymbols, priceTypes, canEdit, canPrint, accountIdByMemberId, myUserId,
}: {
  members: Member[]; dues: Due[]; years: number[]; dueSymbols: DueSymbol[]; priceTypes: DuesPriceType[];
  canEdit: boolean; canPrint: boolean; accountIdByMemberId: Record<string, string>; myUserId: string;
}) {
  // ---------- Khung Hồ sơ (phóng lớn) ----------
  const active = useMemo(
    () => members.filter((x) => x.status !== 'Đã nghỉ').sort((a, b) => Number(a.code) - Number(b.code)),
    [members]
  );
  const [memberId, setMemberId] = useState(active[0]?.id || members[0]?.id || '');
  const viewerRef = useRef<HTMLDivElement>(null);
  const currentIndex = active.findIndex((x) => x.id === memberId);

  const goTo = (i: number) => {
    if (i < 0 || i >= active.length) return;
    setMemberId(active[i].id);
  };
  const goPrev = () => goTo(currentIndex - 1);
  const goNext = () => goTo(currentIndex + 1);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowLeft') goPrev();
      else if (e.key === 'ArrowRight') goNext();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [currentIndex, active]);

  const [year, setYear] = useState(() => {
    const thisYear = new Date().getFullYear();
    return years.includes(thisYear) ? thisYear : (years[years.length - 1] || thisYear);
  });
  const symbolMap = useMemo(() => new Map(dueSymbols.map((s) => [s.code, s])), [dueSymbols]);
  const m = members.find((x) => x.id === memberId);

  function selectAndScroll(id: string) {
    setMemberId(id);
    viewerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // ---------- Danh sách thành viên ----------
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
    if (filter !== 'all') l = l.filter((x) => x.status === filter);
    if (search.trim()) l = l.filter((x) => x.name.toLowerCase().includes(search.trim().toLowerCase()));
    return [...l].sort((a, b) => a.code.localeCompare(b.code));
  }, [members, search, filter]);

  const activeCount = members.filter((x) => x.status !== 'Đã nghỉ');
  const nam = activeCount.filter((x) => x.gender === 'Nam').length;
  const nu = activeCount.filter((x) => x.gender === 'Nữ').length;

  if (!members.length) return <div className="card text-center text-ink/50">Chưa có thành viên nào.</div>;
  if (!m) return null;

  const nb = nextBirthday(m.dob);
  const age = ageFrom(m.dob);
  const months = Array.from({ length: 12 }, (_, i) => i + 1);
  const duesByMonth = Object.fromEntries(
    dues.filter((d) => d.member_id === m.id && d.year === year).map((d) => [d.month, d.status])
  );
  const rows: [string, React.ReactNode][] = [
    ['Mã số', `#${m.code}`],
    ['Ngày sinh', fmtDateVN(m.dob)],
    ['Tuổi', age ?? '—'],
    ['Sinh nhật tới', nb ? (nb.days === 0 ? 'HÔM NAY!' : `Còn ${nb.days} ngày (tròn ${nb.turningAge} tuổi)`) : '—'],
    ['Giới tính', m.gender || '—'],
    ['Phụ huynh', m.parent || '—'],
    ['Điện thoại', m.phone || '—'],
    ['Cấp đai', m.belt || '—'],
    ['Ngày vào', fmtDateVN(m.join_date)],
    ['Trạng thái', m.status],
    ['Ghi chú', m.note || '—'],
  ];

  const messageAccountId = accountIdByMemberId[m.id] || null;
  const canMessage = !!messageAccountId && messageAccountId !== myUserId;

  return (
    <div className="flex flex-col gap-5">
      {/* ---- Hồ sơ (xem phóng lớn 1 thành viên) ---- */}
      <div ref={viewerRef} className="flex flex-col gap-4">
        <div className="card flex items-center gap-2 no-print">
          <button className="btn flex-none" disabled={currentIndex <= 0} onClick={goPrev} title="Hồ sơ trước (phím ←)">◀</button>
          <select className="flex-1 rounded-lg border border-black/15 px-3 py-2" value={memberId} onChange={(e) => setMemberId(e.target.value)}>
            {active.map((o) => <option key={o.id} value={o.id}>#{o.code} · {o.name}</option>)}
          </select>
          <button className="btn flex-none" disabled={currentIndex >= active.length - 1} onClick={goNext} title="Hồ sơ sau (phím →)">▶</button>
          {canPrint && <button className="btn flex-none" onClick={() => window.print()}>🖨️ In / Xuất PDF</button>}
        </div>
        <p className="text-xs text-ink/40 -mt-2 no-print">Mẹo: dùng phím mũi tên ← → để xem hồ sơ trước/sau, hoặc bấm vào 1 thẻ trong danh sách bên dưới để phóng lớn hồ sơ người đó.</p>
        <div className="card">
          <div className="flex gap-4 flex-wrap items-start">
            <div className="w-32 h-32 rounded-xl bg-black/5 flex-none flex items-center justify-center overflow-hidden text-3xl">
              {m.photo_url ? <img src={m.photo_url} alt="" className="w-full h-full object-cover" /> : '👤'}
            </div>
            <div className="flex-1 min-w-[240px]">
              <h1 className="text-xl font-extrabold">{m.name}</h1>
              {nb && nb.days <= 7 && <span className="badge badge-danger mt-1">🎂 Sắp sinh nhật</span>}
              <table className="mt-2"><tbody>
                {rows.map(([k, v]) => <tr key={k}><th className="w-1/3">{k}</th><td>{v}</td></tr>)}
              </tbody></table>
            </div>
          </div>
          {m.achievements && (
            <div className="mt-4 pt-4 border-t">
              <h2 className="font-bold text-sm mb-1.5">🏆 Thành tích đạt được</h2>
              <p className="text-sm text-ink/80 whitespace-pre-wrap">{m.achievements}</p>
            </div>
          )}
          <div className="flex items-center justify-between mt-4 mb-2">
            <h2 className="font-bold text-sm">Quỹ năm theo tháng<span className="hidden print:inline font-normal text-ink/60"> — năm {year}</span></h2>
            <select className="rounded-lg border border-black/15 px-2 py-1 text-sm no-print" value={year} onChange={(e) => setYear(Number(e.target.value))}>
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
          <div className="overflow-x-auto">
            <table><tbody>
              <tr>{months.map((mo) => <th key={mo} className="text-center">{mo}</th>)}</tr>
              <tr>{months.map((mo) => {
                const v = duesByMonth[mo] || '';
                const def = v ? symbolMap.get(v) : null;
                const cls = !v ? 'text-ink/20' : def?.counts ? 'bg-goodBg text-good' : 'bg-black/5 text-ink/40';
                return <td key={mo} className="text-center">
                  <span title={def?.label || ''} className={`inline-flex w-7 h-6 items-center justify-center rounded font-bold text-xs ${cls}`}>{v || '·'}</span>
                </td>;
              })}</tr>
            </tbody></table>
          </div>
          {canMessage && (
            <div className="mt-4 pt-4 border-t no-print">
              <Link href={`/tin-nhan/${messageAccountId}`} className="btn btn-primary btn-sm">✉️ Nhắn tin</Link>
            </div>
          )}
        </div>
      </div>

      {/* ---- Danh sách thành viên ---- */}
      <div className="card flex flex-col gap-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h2 className="font-extrabold text-lg">Danh sách thành viên</h2>
            <p className="text-xs text-ink/50">Tổng: <b>{activeCount.length}</b> · Nam: <b>{nam}</b> · Nữ: <b>{nu}</b></p>
          </div>
          <div className="flex gap-2 no-print">
            {canPrint && <button className="btn" onClick={() => setShowPrintOptions((v) => !v)}>⚙️ Chọn thông tin in</button>}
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
            <p className="text-xs text-ink/50">Chọn các thông tin sẽ xuất hiện khi in / xuất PDF (kèm theo hồ sơ phóng lớn đang xem ở trên):</p>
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
        {list.map((mm) => (
          <div
            key={mm.id}
            role="button"
            tabIndex={0}
            onClick={() => selectAndScroll(mm.id)}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectAndScroll(mm.id); } }}
            className={`relative card text-left flex flex-col gap-1.5 cursor-pointer hover:-translate-y-0.5 transition ${mm.status === 'Đã nghỉ' ? 'opacity-50' : ''} ${mm.id === memberId ? 'ring-2 ring-navy' : ''}`}
          >
            {canEdit && (
              <button
                type="button"
                title="Sửa thông tin"
                className="no-print absolute top-1.5 right-1.5 z-10 bg-white border border-black/10 rounded-full w-7 h-7 flex items-center justify-center text-sm shadow-sm"
                onClick={(e) => { e.stopPropagation(); setEditing(mm); }}
              >✏️</button>
            )}
            <div className="aspect-square rounded-lg bg-black/5 flex items-center justify-center overflow-hidden font-extrabold text-2xl text-ink/40">
              {mm.photo_url ? <img src={mm.photo_url} alt="" className="w-full h-full object-cover" /> : (mm.name[0] || '?')}
            </div>
            <div className="font-bold text-sm leading-tight">{mm.name}</div>
            <div className="text-[11px] text-ink/40 font-semibold">#{mm.code}</div>
            <span className={`badge ${STATUS_BADGE[mm.status] || 'badge-muted'} w-fit`}>{mm.status}</span>
          </div>
        ))}
        {!list.length && <p className="col-span-full text-center text-ink/50 py-8">Không có thành viên nào khớp.</p>}
      </div>

      {/* Bảng chỉ hiện khi in / xuất PDF — gọn gàng hơn lưới ảnh để in trên giấy. */}
      {canPrint && (
        <div className="hidden print:block card">
          <table>
            <thead><tr>{activePrintColumns.map((c) => <th key={c.key}>{c.label}</th>)}</tr></thead>
            <tbody>
              {list.map((mm) => (
                <tr key={mm.id}>
                  {activePrintColumns.map((c) => <td key={c.key}>{c.render(mm, priceTypeLabel)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing !== undefined && (
        <MemberModal member={editing} priceTypes={priceTypes} onClose={() => setEditing(undefined)} />
      )}
    </div>
  );
}
