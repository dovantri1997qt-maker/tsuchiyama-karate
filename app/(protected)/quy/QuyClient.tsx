'use client';

import { useMemo, useState, useTransition } from 'react';
import type { Member, Due, MoneyEntry } from '@/lib/types';
import { fmtYen, fmtDateVN } from '@/lib/format';
import { cycleDue, addMoney, deleteMoney } from './actions';

export default function QuyClient({
  members, dues, expenses, income, years, pricePerMonth, canEdit,
}: {
  members: Member[]; dues: Due[]; expenses: MoneyEntry[]; income: MoneyEntry[];
  years: number[]; pricePerMonth: number; canEdit: boolean;
}) {
  // Mặc định hiển thị theo năm hiện tại (theo ngày hệ thống/trình duyệt), không phải năm xa nhất trong danh sách.
  const [year, setYear] = useState(() => {
    const thisYear = new Date().getFullYear();
    return years.includes(thisYear) ? thisYear : (years[years.length - 1] || thisYear);
  });
  const [pending, start] = useTransition();
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'quy' | 'chi' | 'thu'>('quy');
  const [personFilter, setPersonFilter] = useState('all');

  const active = useMemo(() => members.filter((m) => m.status !== 'Đã nghỉ').sort((a, b) => a.name.localeCompare(b.name, 'vi')), [members]);
  const months = Array.from({ length: 12 }, (_, i) => i + 1);
  const duesMap = useMemo(() => {
    const m = new Map<string, 'O' | 'X'>();
    dues.filter((d) => d.year === year).forEach((d) => m.set(`${d.member_id}-${d.month}`, d.status));
    return m;
  }, [dues, year]);

  const totalDuesOk = Array.from(duesMap.values()).filter((v) => v === 'O').length;
  const thuQuy = totalDuesOk * pricePerMonth;
  const expY = expenses.filter((e) => e.year === year);
  const incY = income.filter((e) => e.year === year);
  const totalChi = expY.reduce((s, e) => s + Number(e.amount), 0);
  const totalThuKhac = incY.reduce((s, e) => s + Number(e.amount), 0);
  const ton = thuQuy + totalThuKhac - totalChi;

  const people = (table: MoneyEntry[]) => Array.from(new Set(table.map((e) => e.person).filter(Boolean))) as string[];
  const filteredExp = personFilter === 'all' ? expY : expY.filter((e) => e.person === personFilter);
  const filteredInc = personFilter === 'all' ? incY : incY.filter((e) => e.person === personFilter);

  function act(fn: () => Promise<any>) {
    start(async () => { setError(''); try { await fn(); } catch (e: any) { setError(e.message); } });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="card flex flex-wrap items-center gap-2">
        <h1 className="font-extrabold text-lg mr-auto">Quỹ lớp</h1>
        <select className="rounded-lg border border-black/15 px-2 py-1.5 text-sm" value={year} onChange={(e) => { setYear(Number(e.target.value)); setPersonFilter('all'); }}>
          {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="card text-center"><div className="text-xs text-ink/50">Thu quỹ hàng tháng</div><div className="font-extrabold text-lg text-good">{fmtYen(thuQuy)}</div></div>
        <div className="card text-center"><div className="text-xs text-ink/50">Thu khác</div><div className="font-extrabold text-lg text-good">{fmtYen(totalThuKhac)}</div></div>
        <div className="card text-center"><div className="text-xs text-ink/50">Chi</div><div className="font-extrabold text-lg text-danger">{fmtYen(totalChi)}</div></div>
        <div className="card text-center"><div className="text-xs text-ink/50">Tồn quỹ</div><div className="font-extrabold text-lg">{fmtYen(ton)}</div></div>
      </div>

      <div className="flex gap-2">
        {(['quy', 'thu', 'chi'] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`btn btn-sm ${tab === t ? 'btn-primary' : ''}`}>
            {t === 'quy' ? 'Đóng quỹ hàng tháng' : t === 'thu' ? 'Thu khác' : 'Khoản chi'}
          </button>
        ))}
      </div>

      {error && <p className="text-sm text-danger font-semibold">{error}</p>}

      {tab === 'quy' && (
        <div className="card overflow-x-auto">
          <p className="text-xs text-ink/50 mb-2">{canEdit ? 'Bấm vào ô để chuyển: trống → O (đã đóng) → X (chưa đóng) → trống.' : 'Chỉ admin / HLV mới chỉnh sửa được.'} Đơn giá: {fmtYen(pricePerMonth)}/tháng.</p>
          <table>
            <thead><tr><th>Thành viên</th>{months.map((mo) => <th key={mo} className="text-center">T{mo}</th>)}</tr></thead>
            <tbody>
              {active.map((m) => (
                <tr key={m.id}>
                  <td className="font-semibold whitespace-nowrap">{m.name}</td>
                  {months.map((mo) => {
                    const v = duesMap.get(`${m.id}-${mo}`) || '';
                    return (
                      <td key={mo} className="text-center">
                        <button
                          disabled={!canEdit || pending}
                          onClick={() => act(() => cycleDue(year, m.id, mo, v))}
                          className={`w-7 h-6 rounded font-bold text-xs ${v === 'O' ? 'bg-goodBg text-good' : v === 'X' ? 'bg-dangerBg text-danger' : 'bg-black/5 text-ink/20'}`}
                        >{v || '·'}</button>
                      </td>
                    );
                  })}
                </tr>
              ))}
              {!active.length && <tr><td colSpan={13} className="text-center text-ink/50 py-6">Chưa có thành viên.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {(tab === 'chi' || tab === 'thu') && (
        <MoneySection
          table={tab === 'chi' ? 'expenses' : 'income'}
          rows={tab === 'chi' ? filteredExp : filteredInc}
          people={people(tab === 'chi' ? expY : incY)}
          personFilter={personFilter} setPersonFilter={setPersonFilter}
          year={year} canEdit={canEdit} pending={pending} act={act}
        />
      )}
    </div>
  );
}

function MoneySection({
  table, rows, people, personFilter, setPersonFilter, year, canEdit, pending, act,
}: {
  table: 'expenses' | 'income'; rows: MoneyEntry[]; people: string[];
  personFilter: string; setPersonFilter: (v: string) => void; year: number;
  canEdit: boolean; pending: boolean; act: (fn: () => Promise<any>) => void;
}) {
  const label = table === 'expenses' ? 'khoản chi' : 'khoản thu khác';
  const total = rows.reduce((s, r) => s + Number(r.amount), 0);
  return (
    <div className="flex flex-col gap-3">
      {canEdit && (
        <div className="card">
          <h2 className="font-bold text-sm mb-2">+ Thêm {label} (năm {year})</h2>
          <form
            id={`mf-${table}`}
            action={(fd) => act(async () => { await addMoney(table, fd); (document.getElementById(`mf-${table}`) as HTMLFormElement)?.reset(); })}
            className="grid sm:grid-cols-5 gap-2 items-end"
          >
            <input type="hidden" name="year" value={year} />
            <label className="field text-xs sm:col-span-2">Nội dung<input name="content" required /></label>
            <label className="field text-xs">Người<input name="person" /></label>
            <label className="field text-xs">Ngày<input type="date" name="happened_on" /></label>
            <label className="field text-xs">Số tiền (¥)<input name="amount" type="number" required /></label>
            <label className="field text-xs sm:col-span-4">Ghi chú<input name="note" /></label>
            <button className="btn btn-primary" disabled={pending}>Thêm</button>
          </form>
        </div>
      )}
      <div className="card">
        <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
          <select className="rounded-lg border border-black/15 px-2 py-1.5 text-sm" value={personFilter} onChange={(e) => setPersonFilter(e.target.value)}>
            <option value="all">Tất cả người</option>
            {people.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          <div className="font-bold text-sm">Tổng: {fmtYen(total)}</div>
        </div>
        <div className="overflow-x-auto">
          <table>
            <thead><tr><th>Ngày</th><th>Nội dung</th><th>Người</th><th>Số tiền</th><th>Ghi chú</th>{canEdit && <th></th>}</tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{fmtDateVN(r.happened_on)}</td>
                  <td>{r.content}</td>
                  <td>{r.person || '—'}</td>
                  <td>{fmtYen(r.amount)}</td>
                  <td>{r.note || '—'}</td>
                  {canEdit && <td><button className="btn btn-sm btn-danger" disabled={pending} onClick={() => act(async () => { if (confirm('Xoá dòng này?')) await deleteMoney(table, r.id); })}>Xoá</button></td>}
                </tr>
              ))}
              {!rows.length && <tr><td colSpan={canEdit ? 6 : 5} className="text-center text-ink/50 py-6">Chưa có dữ liệu.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
