'use client';

import { useMemo, useRef, useState, useTransition } from 'react';
import type { Practice } from '@/lib/types';
import { weekdayOf } from '@/lib/format';
import { addPractice, deletePractice, deletePractices, generateWeekends } from './actions';

/** Ô nhập ngày: vừa có thể bấm chọn trên lịch, vừa có thể tự gõ trực tiếp (dd/mm/yyyy). */
function DateField({ name }: { name: string }) {
  const [text, setText] = useState('');
  const [iso, setIso] = useState('');
  const dateRef = useRef<HTMLInputElement>(null);

  const isoToDmy = (v: string) => {
    const [y, m, d] = v.split('-');
    return y && m && d ? `${d}/${m}/${y}` : '';
  };
  const dmyToIso = (v: string) => {
    const m = v.trim().match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
    if (!m) return '';
    const d = m[1].padStart(2, '0');
    const mo = m[2].padStart(2, '0');
    return `${m[3]}-${mo}-${d}`;
  };

  return (
    <div className="flex gap-1">
      <input
        type="text"
        inputMode="numeric"
        placeholder="ngày/tháng/năm"
        value={text}
        onChange={(e) => { setText(e.target.value); setIso(dmyToIso(e.target.value)); }}
      />
      <button
        type="button"
        aria-label="Chọn ngày trên lịch"
        className="btn btn-sm flex-none px-2.5"
        onClick={() => {
          const el = dateRef.current as (HTMLInputElement & { showPicker?: () => void }) | null;
          if (el?.showPicker) el.showPicker(); else el?.focus();
        }}
      >📅</button>
      <input
        ref={dateRef}
        type="date"
        value={iso}
        onChange={(e) => { setIso(e.target.value); setText(isoToDmy(e.target.value)); }}
        style={{ position: 'absolute', opacity: 0, width: 0, height: 0, padding: 0, border: 0, pointerEvents: 'none' }}
        tabIndex={-1}
        aria-hidden
      />
      <input type="hidden" name={name} value={iso} />
    </div>
  );
}

export default function LichTapClient({ practice, canEdit }: { practice: Practice[]; canEdit: boolean }) {
  const years = useMemo(() => {
    const s = new Set(practice.map((p) => Number(p.happened_on.slice(0, 4))));
    const thisYear = new Date().getFullYear();
    s.add(thisYear);
    // Luôn hiển thị sẵn các năm tới 2030 để có thể tạo lịch trước; có thể bổ sung thêm sau.
    for (let y = thisYear; y <= 2030; y++) s.add(y);
    return Array.from(s).sort((a, b) => b - a);
  }, [practice]);
  // Mặc định hiển thị theo năm hiện tại (theo ngày hệ thống/trình duyệt), không phải năm xa nhất trong danh sách.
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [month, setMonth] = useState<number | 'all'>('all');
  const [pending, start] = useTransition();
  const [error, setError] = useState('');
  const [genMonth, setGenMonth] = useState(new Date().getMonth() + 1);
  const [genSatTime, setGenSatTime] = useState('19:00 - 20:30');
  const [genSunTime, setGenSunTime] = useState('19:00 - 20:30');
  const [genSatRoom, setGenSatRoom] = useState('');
  const [genSunRoom, setGenSunRoom] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [dateFieldKey, setDateFieldKey] = useState(0);

  const list = practice
    .filter((p) => p.happened_on.startsWith(String(year)))
    .filter((p) => month === 'all' || Number(p.happened_on.slice(5, 7)) === month)
    .sort((a, b) => a.happened_on.localeCompare(b.happened_on));

  const allSelected = list.length > 0 && list.every((p) => selected.has(p.id));
  const toggleAll = () => {
    setSelected((s) => {
      if (allSelected) return new Set();
      return new Set(list.map((p) => p.id));
    });
  };
  const toggleOne = (id: string) => {
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="card flex flex-wrap items-center gap-2">
        <h1 className="font-extrabold text-lg mr-auto">
          Lịch tập
          <span className="hidden print:inline font-normal text-sm text-ink/60"> — năm {year}{month !== 'all' ? `, tháng ${month}` : ''}</span>
        </h1>
        {canEdit && <button className="btn no-print" onClick={() => window.print()}>🖨️ In / Xuất PDF</button>}
        <select className="rounded-lg border border-black/15 px-2 py-1.5 text-sm no-print" value={year} onChange={(e) => setYear(Number(e.target.value))}>
          {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
        <select className="rounded-lg border border-black/15 px-2 py-1.5 text-sm no-print" value={month} onChange={(e) => setMonth(e.target.value === 'all' ? 'all' : Number(e.target.value))}>
          <option value="all">Cả năm</option>
          {Array.from({ length: 12 }, (_, i) => i + 1).map((mo) => <option key={mo} value={mo}>Tháng {mo}</option>)}
        </select>
      </div>

      {canEdit && (
        <div className="card flex flex-col gap-3 no-print">
          <h2 className="font-bold text-sm">+ Thêm buổi tập</h2>
          <form
            action={(fd) => start(async () => {
              setError('');
              try {
                await addPractice(fd);
                (document.getElementById('pf') as HTMLFormElement)?.reset();
                setDateFieldKey((k) => k + 1);
              } catch (e: any) { setError(e.message); }
            })}
            id="pf" className="grid sm:grid-cols-4 gap-2 items-end"
          >
            <label className="field text-xs">Ngày<DateField key={dateFieldKey} name="happened_on" /></label>
            <label className="field text-xs">Giờ<input name="time_range" placeholder="19:00 - 20:30" /></label>
            <label className="field text-xs">Phòng<input name="room" placeholder="Nhà thi đấu A" /></label>
            <label className="field text-xs">Ghi chú<input name="note" /></label>
            <button className="btn btn-primary sm:col-span-4" disabled={pending}>Thêm</button>
          </form>

          <div className="border-t pt-3 flex flex-wrap gap-2 items-end">
            <label className="field text-xs">Tháng
              <select value={genMonth} onChange={(e) => setGenMonth(Number(e.target.value))}>
                {Array.from({ length: 12 }, (_, i) => i + 1).map((mo) => <option key={mo} value={mo}>Tháng {mo}</option>)}
              </select>
            </label>
            <label className="field text-xs">Giờ Thứ 7<input value={genSatTime} onChange={(e) => setGenSatTime(e.target.value)} /></label>
            <label className="field text-xs">Phòng Thứ 7<input value={genSatRoom} onChange={(e) => setGenSatRoom(e.target.value)} /></label>
            <label className="field text-xs">Giờ Chủ nhật<input value={genSunTime} onChange={(e) => setGenSunTime(e.target.value)} /></label>
            <label className="field text-xs">Phòng Chủ nhật<input value={genSunRoom} onChange={(e) => setGenSunRoom(e.target.value)} /></label>
            <button
              className="btn" disabled={pending}
              onClick={() => start(async () => {
                setError('');
                try {
                  const n = await generateWeekends(year, genMonth, genSatTime, genSunTime, genSatRoom, genSunRoom);
                  alert(`Đã tạo thêm ${n} buổi tập Thứ 7 / Chủ nhật cho tháng ${genMonth}/${year}.`);
                } catch (e: any) { setError(e.message); }
              })}
            >Tự tạo lịch cuối tuần cho tháng {genMonth}/{year}</button>
          </div>
          {error && <p className="text-sm text-danger font-semibold">{error}</p>}
        </div>
      )}

      {canEdit && selected.size > 0 && (
        <div className="card bg-infoBg text-info text-sm font-semibold flex items-center justify-between flex-wrap gap-2 no-print">
          Đã chọn {selected.size} buổi tập
          <button
            className="btn btn-sm btn-danger"
            disabled={pending}
            onClick={() => start(async () => {
              if (confirm(`Xoá ${selected.size} buổi tập đã chọn? Không thể hoàn tác.`)) {
                try { await deletePractices(Array.from(selected)); setSelected(new Set()); } catch (e: any) { setError(e.message); }
              }
            })}
          >Xoá đã chọn</button>
        </div>
      )}

      <div className="card overflow-x-auto">
        <table>
          <thead><tr>
            {canEdit && <th className="no-print"><input type="checkbox" checked={allSelected} onChange={toggleAll} /></th>}
            <th>Ngày</th><th>Thứ</th><th>Giờ</th><th>Phòng</th><th>Ghi chú</th>{canEdit && <th className="no-print"></th>}
          </tr></thead>
          <tbody>
            {list.map((p) => (
              <tr key={p.id}>
                {canEdit && <td className="no-print"><input type="checkbox" checked={selected.has(p.id)} onChange={() => toggleOne(p.id)} /></td>}
                <td>{p.happened_on.split('-').reverse().join('/')}</td>
                <td>{weekdayOf(p.happened_on)}</td>
                <td>{p.time_range || '—'}</td>
                <td>{p.room || '—'}</td>
                <td>{p.note || '—'}</td>
                {canEdit && <td className="no-print">
                  <button className="btn btn-sm btn-danger" disabled={pending} onClick={() => start(async () => {
                    if (confirm('Xoá buổi tập này?')) { try { await deletePractice(p.id); } catch (e: any) { setError(e.message); } }
                  })}>Xoá</button>
                </td>}
              </tr>
            ))}
            {!list.length && <tr><td colSpan={canEdit ? 7 : 5} className="text-center text-ink/50 py-6">Không có buổi tập nào.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
