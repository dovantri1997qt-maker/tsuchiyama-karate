'use client';

import { useMemo, useState, useTransition } from 'react';
import type { Practice } from '@/lib/types';
import { weekdayOf } from '@/lib/format';
import { addPractice, deletePractice, generateWeekends } from './actions';

export default function LichTapClient({ practice, canEdit }: { practice: Practice[]; canEdit: boolean }) {
  const years = useMemo(() => {
    const s = new Set(practice.map((p) => Number(p.happened_on.slice(0, 4))));
    s.add(new Date().getFullYear());
    return Array.from(s).sort((a, b) => b - a);
  }, [practice]);
  const [year, setYear] = useState(years[0]);
  const [month, setMonth] = useState<number | 'all'>('all');
  const [pending, start] = useTransition();
  const [error, setError] = useState('');
  const [genTime, setGenTime] = useState('19:00 - 20:30');
  const [genRoom, setGenRoom] = useState('');

  const list = practice
    .filter((p) => p.happened_on.startsWith(String(year)))
    .filter((p) => month === 'all' || Number(p.happened_on.slice(5, 7)) === month)
    .sort((a, b) => a.happened_on.localeCompare(b.happened_on));

  return (
    <div className="flex flex-col gap-4">
      <div className="card flex flex-wrap items-center gap-2">
        <h1 className="font-extrabold text-lg mr-auto">Lịch tập</h1>
        <select className="rounded-lg border border-black/15 px-2 py-1.5 text-sm" value={year} onChange={(e) => setYear(Number(e.target.value))}>
          {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
        <select className="rounded-lg border border-black/15 px-2 py-1.5 text-sm" value={month} onChange={(e) => setMonth(e.target.value === 'all' ? 'all' : Number(e.target.value))}>
          <option value="all">Cả năm</option>
          {Array.from({ length: 12 }, (_, i) => i + 1).map((mo) => <option key={mo} value={mo}>Tháng {mo}</option>)}
        </select>
      </div>

      {canEdit && (
        <div className="card flex flex-col gap-3">
          <h2 className="font-bold text-sm">+ Thêm buổi tập</h2>
          <form
            action={(fd) => start(async () => { setError(''); try { await addPractice(fd); (document.getElementById('pf') as HTMLFormElement)?.reset(); } catch (e: any) { setError(e.message); } })}
            id="pf" className="grid sm:grid-cols-4 gap-2 items-end"
          >
            <label className="field text-xs">Ngày<input type="date" name="happened_on" required /></label>
            <label className="field text-xs">Giờ<input name="time_range" placeholder="19:00 - 20:30" /></label>
            <label className="field text-xs">Phòng<input name="room" placeholder="Nhà thi đấu A" /></label>
            <label className="field text-xs">Ghi chú<input name="note" /></label>
            <button className="btn btn-primary sm:col-span-4" disabled={pending}>Thêm</button>
          </form>

          <div className="border-t pt-3 flex flex-wrap gap-2 items-end">
            <label className="field text-xs">Giờ cuối tuần<input value={genTime} onChange={(e) => setGenTime(e.target.value)} /></label>
            <label className="field text-xs">Phòng<input value={genRoom} onChange={(e) => setGenRoom(e.target.value)} /></label>
            <button
              className="btn" disabled={pending}
              onClick={() => start(async () => {
                setError('');
                try {
                  const n = await generateWeekends(year, genTime, genRoom);
                  alert(`Đã tạo thêm ${n} buổi tập Thứ 7 / Chủ nhật cho năm ${year}.`);
                } catch (e: any) { setError(e.message); }
              })}
            >Tự tạo lịch cuối tuần cho năm {year}</button>
          </div>
          {error && <p className="text-sm text-danger font-semibold">{error}</p>}
        </div>
      )}

      <div className="card overflow-x-auto">
        <table>
          <thead><tr><th>Ngày</th><th>Thứ</th><th>Giờ</th><th>Phòng</th><th>Ghi chú</th>{canEdit && <th></th>}</tr></thead>
          <tbody>
            {list.map((p) => (
              <tr key={p.id}>
                <td>{p.happened_on.split('-').reverse().join('/')}</td>
                <td>{weekdayOf(p.happened_on)}</td>
                <td>{p.time_range || '—'}</td>
                <td>{p.room || '—'}</td>
                <td>{p.note || '—'}</td>
                {canEdit && <td>
                  <button className="btn btn-sm btn-danger" disabled={pending} onClick={() => start(async () => {
                    if (confirm('Xoá buổi tập này?')) { try { await deletePractice(p.id); } catch (e: any) { setError(e.message); } }
                  })}>Xoá</button>
                </td>}
              </tr>
            ))}
            {!list.length && <tr><td colSpan={canEdit ? 6 : 5} className="text-center text-ink/50 py-6">Không có buổi tập nào.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
