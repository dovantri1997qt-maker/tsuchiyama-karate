'use client';

import { useMemo, useState } from 'react';
import type { Member, Due } from '@/lib/types';
import { ageFrom, fmtDateVN, nextBirthday } from '@/lib/format';

export default function HoSoClient({ members, dues, years }: { members: Member[]; dues: Due[]; years: number[] }) {
  const active = useMemo(() => members.filter((m) => m.status !== 'Đã nghỉ').sort((a, b) => a.name.localeCompare(b.name, 'vi')), [members]);
  const [memberId, setMemberId] = useState(active[0]?.id || '');
  const [year, setYear] = useState(years[years.length - 1] || new Date().getFullYear());
  const m = active.find((x) => x.id === memberId);

  if (!active.length) return <div className="card text-center text-ink/50">Chưa có thành viên đang hoạt động.</div>;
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

  return (
    <div className="flex flex-col gap-4">
      <div className="card">
        <select className="w-full rounded-lg border border-black/15 px-3 py-2" value={memberId} onChange={(e) => setMemberId(e.target.value)}>
          {active.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
        </select>
      </div>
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
          <h2 className="font-bold text-sm">Quỹ năm theo tháng</h2>
          <select className="rounded-lg border border-black/15 px-2 py-1 text-sm" value={year} onChange={(e) => setYear(Number(e.target.value))}>
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <div className="overflow-x-auto">
          <table><tbody>
            <tr>{months.map((mo) => <th key={mo} className="text-center">{mo}</th>)}</tr>
            <tr>{months.map((mo) => {
              const v = duesByMonth[mo] || '';
              return <td key={mo} className="text-center">
                <span className={`inline-flex w-7 h-6 items-center justify-center rounded font-bold text-xs ${v === 'O' ? 'bg-goodBg text-good' : v === 'X' ? 'bg-black/5 text-ink/40' : 'text-ink/20'}`}>{v || '·'}</span>
              </td>;
            })}</tr>
          </tbody></table>
        </div>
      </div>
    </div>
  );
}
