'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { MemberPublic } from '@/lib/types';
import { ageFrom, fmtDateVN } from '@/lib/format';

const STATUS_BADGE: Record<string, string> = {
  'Đang tập': 'badge-good', 'Tạm nghỉ': 'badge-warn', 'Về VN': 'badge-info', 'Đã nghỉ': 'badge-muted',
};

/** Bản dành cho khách chưa đăng nhập — cùng bố cục (Hồ sơ phóng lớn + Danh sách) như bản đầy đủ,
 * nhưng chỉ đọc từ view công khai `members_public` (giới hạn cột), không có Quỹ/in/sửa. */
export default function PublicThanhVienClient({ members }: { members: MemberPublic[] }) {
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

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const list = useMemo(() => {
    let l = members;
    if (filter !== 'all') l = l.filter((x) => x.status === filter);
    if (search.trim()) l = l.filter((x) => x.name.toLowerCase().includes(search.trim().toLowerCase()));
    return [...l].sort((a, b) => a.code.localeCompare(b.code));
  }, [members, search, filter]);

  const m = members.find((x) => x.id === memberId);

  function selectAndScroll(id: string) {
    setMemberId(id);
    viewerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  if (!members.length) return <div className="card text-center text-ink/50">Chưa có thành viên đang hoạt động.</div>;
  if (!m) return null;

  const rows: [string, React.ReactNode][] = [
    ['Mã số', `#${m.code}`],
    ['Ngày sinh', fmtDateVN(m.dob)],
    ['Tuổi', ageFrom(m.dob) ?? '—'],
    ['Giới tính', m.gender || '—'],
    ['Cấp đai', m.belt || '—'],
    ['Ngày tham gia', fmtDateVN(m.join_date)],
    ['Trạng thái', m.status],
  ];

  return (
    <div className="flex flex-col gap-5">
      <div ref={viewerRef} className="flex flex-col gap-4">
        <p className="text-xs text-ink/50 -mt-1">
          Đây là thông tin cơ bản, công khai. Đăng nhập bằng tài khoản thành viên để xem đầy đủ hồ sơ và tình trạng đóng quỹ.
        </p>
        <div className="card flex items-center gap-2">
          <button className="btn flex-none" disabled={currentIndex <= 0} onClick={goPrev} title="Hồ sơ trước (phím ←)">◀</button>
          <select className="flex-1 rounded-lg border border-black/15 px-3 py-2" value={memberId} onChange={(e) => setMemberId(e.target.value)}>
            {active.map((o) => <option key={o.id} value={o.id}>#{o.code} · {o.name}</option>)}
          </select>
          <button className="btn flex-none" disabled={currentIndex >= active.length - 1} onClick={goNext} title="Hồ sơ sau (phím →)">▶</button>
        </div>
        <p className="text-xs text-ink/40 -mt-2">Mẹo: dùng phím mũi tên ← → để xem hồ sơ trước/sau, hoặc bấm vào 1 thẻ trong danh sách bên dưới để phóng lớn hồ sơ người đó.</p>
        <div className="card">
          <div className="flex gap-4 flex-wrap items-start">
            <div className="w-32 h-32 rounded-xl bg-black/5 flex-none flex items-center justify-center overflow-hidden text-3xl">
              {m.photo_url ? <img src={m.photo_url} alt="" className="w-full h-full object-cover" /> : '👤'}
            </div>
            <div className="flex-1 min-w-[240px]">
              <h1 className="text-xl font-extrabold">{m.name}</h1>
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
        </div>
      </div>

      <div className="card flex flex-col gap-3">
        <h2 className="font-extrabold text-lg">Danh sách thành viên</h2>
        <div className="flex gap-2 flex-wrap">
          <input className="flex-1 min-w-[160px] rounded-lg border border-black/15 px-3 py-2 text-sm" placeholder="Tìm theo tên…" value={search} onChange={(e) => setSearch(e.target.value)} />
          <select className="rounded-lg border border-black/15 px-3 py-2 text-sm" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">Tất cả trạng thái</option>
            {['Đang tập', 'Tạm nghỉ', 'Về VN', 'Đã nghỉ'].map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
        {list.map((mm) => (
          <div
            key={mm.id}
            role="button"
            tabIndex={0}
            onClick={() => selectAndScroll(mm.id)}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectAndScroll(mm.id); } }}
            className={`card text-left flex flex-col gap-1.5 cursor-pointer hover:-translate-y-0.5 transition ${mm.status === 'Đã nghỉ' ? 'opacity-50' : ''} ${mm.id === memberId ? 'ring-2 ring-navy' : ''}`}
          >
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
    </div>
  );
}
