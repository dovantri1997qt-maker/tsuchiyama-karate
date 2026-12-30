'use client';

import { useEffect, useMemo, useState } from 'react';
import type { MemberPublic } from '@/lib/types';
import { ageFrom, fmtDateVN } from '@/lib/format';

export default function PublicHoSoClient({ members }: { members: MemberPublic[] }) {
  // Sắp xếp theo thứ tự mã số (tăng dần) để bấm mũi tên/phím mũi tên chuyển qua lại cho đúng thứ tự.
  const active = useMemo(
    () => members.filter((m) => m.status !== 'Đã nghỉ').sort((a, b) => Number(a.code) - Number(b.code)),
    [members]
  );
  const [memberId, setMemberId] = useState(active[0]?.id || '');
  const m = active.find((x) => x.id === memberId);
  const currentIndex = active.findIndex((x) => x.id === memberId);
  const goTo = (i: number) => {
    if (i < 0 || i >= active.length) return;
    setMemberId(active[i].id);
  };
  const goPrev = () => goTo(currentIndex - 1);
  const goNext = () => goTo(currentIndex + 1);

  // Bấm phím mũi tên trái/phải để xem hồ sơ trước/sau — bỏ qua khi đang gõ vào ô nhập/chọn khác.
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

  if (!active.length) return <div className="card text-center text-ink/50">Chưa có thành viên đang hoạt động.</div>;
  if (!m) return null;

  const rows: [string, React.ReactNode][] = [
    ['Mã số', `#${m.code}`],
    ['Tuổi', ageFrom(m.dob) ?? '—'],
    ['Giới tính', m.gender || '—'],
    ['Cấp đai', m.belt || '—'],
    ['Ngày tham gia', fmtDateVN(m.join_date)],
    ['Trạng thái', m.status],
  ];

  return (
    <div className="flex flex-col gap-4">
      <p className="text-xs text-ink/50 -mt-1 no-print">
        Đây là thông tin cơ bản, công khai. Đăng nhập bằng tài khoản thành viên để xem đầy đủ hồ sơ và tình trạng đóng quỹ.
      </p>
      <div className="card flex items-center gap-2 no-print">
        <button className="btn flex-none" disabled={currentIndex <= 0} onClick={goPrev} title="Hồ sơ trước (phím ←)">◀</button>
        <select className="flex-1 rounded-lg border border-black/15 px-3 py-2" value={memberId} onChange={(e) => setMemberId(e.target.value)}>
          {active.map((o) => <option key={o.id} value={o.id}>#{o.code} · {o.name}</option>)}
        </select>
        <button className="btn flex-none" disabled={currentIndex >= active.length - 1} onClick={goNext} title="Hồ sơ sau (phím →)">▶</button>
        <button className="btn flex-none" onClick={() => window.print()}>🖨️ In / Xuất PDF</button>
      </div>
      <p className="text-xs text-ink/40 -mt-2 no-print">Mẹo: dùng phím mũi tên ← → trên bàn phím để xem hồ sơ trước/sau. Hồ sơ {currentIndex + 1}/{active.length}.</p>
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
  );
}
