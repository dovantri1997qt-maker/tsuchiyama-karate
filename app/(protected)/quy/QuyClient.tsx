'use client';

import { useMemo, useState, useTransition } from 'react';
import type { Member, Due, MoneyEntry, DuesPriceType, DueSymbol } from '@/lib/types';
import { fmtYen, fmtDateVN } from '@/lib/format';
import { cycleDue, addMoney, updateMoney, deleteMoney, saveDuesPriceTypes, saveDueSymbols } from './actions';

export default function QuyClient({
  members, dues, expenses, income, years, duesPriceTypes, dueSymbols, canEdit, canPrint,
}: {
  members: Member[]; dues: Due[]; expenses: MoneyEntry[]; income: MoneyEntry[];
  years: number[]; duesPriceTypes: DuesPriceType[]; dueSymbols: DueSymbol[]; canEdit: boolean; canPrint: boolean;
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
  const [statusFilter, setStatusFilter] = useState('all');
  const [monthFilter, setMonthFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSettings, setShowSettings] = useState(false);

  // Thành viên đã nghỉ vẫn hiển thị trong năm họ còn tham gia — chỉ ẩn kể từ năm sau khi đã nghỉ.
  // Nếu chưa nhập ngày nghỉ cụ thể thì vẫn hiển thị (an toàn hơn là giấu mất dữ liệu cũ).
  const visibleMembers = useMemo(() => {
    return members
      .filter((m) => {
        const joinYear = m.join_date ? Number(m.join_date.slice(0, 4)) : null;
        const leaveYear = m.leave_date ? Number(m.leave_date.slice(0, 4)) : null;
        if (joinYear && joinYear > year) return false;
        if (m.status === 'Đã nghỉ' && leaveYear && leaveYear < year) return false;
        if (statusFilter !== 'all' && m.status !== statusFilter) return false;
        return true;
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  }, [members, year, statusFilter]);

  const months = Array.from({ length: 12 }, (_, i) => i + 1);
  const duesYear = useMemo(() => dues.filter((d) => d.year === year), [dues, year]);
  const duesMap = useMemo(() => {
    const m = new Map<string, string>();
    duesYear.forEach((d) => m.set(`${d.member_id}-${d.month}`, d.status));
    return m;
  }, [duesYear]);
  const symbolMap = useMemo(() => new Map(dueSymbols.map((s) => [s.code, s])), [dueSymbols]);
  const priceTypeMap = useMemo(() => new Map(duesPriceTypes.map((p) => [p.id, p])), [duesPriceTypes]);

  // Thu quỹ = tổng số tiền đã khoá lại tại thời điểm đánh dấu (không tính lại theo đơn giá hiện tại),
  // nên nếu đơn giá được điều chỉnh sau này, số liệu các tháng đã đóng trước đó không bị thay đổi.
  const thuQuy = duesYear.reduce((s, d) => s + Number(d.amount || 0), 0);
  const expY = expenses.filter((e) => e.year === year);
  const incY = income.filter((e) => e.year === year);
  const totalChi = expY.reduce((s, e) => s + Number(e.amount), 0);
  const totalThuKhac = incY.reduce((s, e) => s + Number(e.amount), 0);
  const ton = thuQuy + totalThuKhac - totalChi;

  // Trạng thái của người đứng tên khoản thu/chi, tra theo tên trùng với thành viên (nếu có) — dùng để lọc khi in.
  const statusByName = useMemo(() => new Map(members.map((m) => [m.name, m.status])), [members]);
  const people = (table: MoneyEntry[]) => Array.from(new Set(table.map((e) => e.person).filter(Boolean))) as string[];
  // Lọc theo người, trạng thái, tháng (rút từ ngày chi/thu) và từ khoá tìm kiếm (nội dung/ghi chú/người).
  const byFilters = (rows: MoneyEntry[]) => rows
    .filter((e) => personFilter === 'all' || e.person === personFilter)
    .filter((e) => statusFilter === 'all' || statusByName.get(e.person || '') === statusFilter)
    .filter((e) => monthFilter === 'all' || Number(e.happened_on?.slice(5, 7) || 0) === Number(monthFilter))
    .filter((e) => {
      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return (e.content || '').toLowerCase().includes(q) || (e.note || '').toLowerCase().includes(q) || (e.person || '').toLowerCase().includes(q);
    });
  const filteredExp = byFilters(expY);
  const filteredInc = byFilters(incY);

  function act(fn: () => Promise<any>) {
    start(async () => { setError(''); try { await fn(); } catch (e: any) { setError(e.message); } });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="card flex flex-wrap items-center gap-2">
        <h1 className="font-extrabold text-lg mr-auto">
          Quỹ lớp
          <span className="hidden print:inline font-normal text-sm text-ink/60"> — năm {year}</span>
        </h1>
        {canPrint && <button className="btn btn-sm no-print" onClick={() => window.print()}>🖨️ In / Xuất PDF</button>}
        <select className="rounded-lg border border-black/15 px-2 py-1.5 text-sm no-print" value={year} onChange={(e) => { setYear(Number(e.target.value)); setPersonFilter('all'); }}>
          {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
        {canEdit && <button className="btn btn-sm no-print" onClick={() => setShowSettings((v) => !v)}>⚙ Đơn giá &amp; ký hiệu</button>}
      </div>

      {canEdit && showSettings && (
        <div className="no-print">
          <SettingsPanel duesPriceTypes={duesPriceTypes} dueSymbols={dueSymbols} pending={pending} act={act} />
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="card text-center"><div className="text-xs text-ink/50">Thu quỹ hàng tháng</div><div className="font-extrabold text-lg text-good">{fmtYen(thuQuy)}</div></div>
        <div className="card text-center"><div className="text-xs text-ink/50">Thu khác</div><div className="font-extrabold text-lg text-good">{fmtYen(totalThuKhac)}</div></div>
        <div className="card text-center"><div className="text-xs text-ink/50">Chi</div><div className="font-extrabold text-lg text-danger">{fmtYen(totalChi)}</div></div>
        <div className="card text-center"><div className="text-xs text-ink/50">Tồn quỹ</div><div className="font-extrabold text-lg">{fmtYen(ton)}</div></div>
      </div>

      <div className="flex gap-2 no-print">
        {(['quy', 'thu', 'chi'] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`btn btn-sm ${tab === t ? 'btn-primary' : ''}`}>
            {t === 'quy' ? 'Đóng quỹ hàng tháng' : t === 'thu' ? 'Thu khác' : 'Khoản chi'}
          </button>
        ))}
      </div>

      {error && <p className="text-sm text-danger font-semibold">{error}</p>}

      {tab === 'quy' && (
        <div className="card overflow-x-auto">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <p className="text-xs text-ink/50">
              {canEdit ? 'Bấm vào ô để chuyển lần lượt qua các ký hiệu bên dưới, bấm hết vòng sẽ về trống.' : 'Chỉ admin / HLV mới chỉnh sửa được.'}
              {' '}Ký hiệu: {dueSymbols.map((s) => `${s.code} = ${s.label}`).join(', ')}.
              {' '}Đơn giá: {duesPriceTypes.map((p) => `${p.label} ${fmtYen(p.amount)}`).join(' · ')}.
            </p>
            <select className="rounded-lg border border-black/15 px-2 py-1.5 text-sm no-print" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} title="Lọc thành viên theo trạng thái để in">
              <option value="all">Tất cả trạng thái</option>
              <option value="Đang tập">Đang tập</option>
              <option value="Tạm nghỉ">Tạm nghỉ</option>
              <option value="Về VN">Về VN</option>
              <option value="Đã nghỉ">Đã nghỉ</option>
            </select>
            {statusFilter !== 'all' && <span className="hidden print:inline text-xs text-ink/60">Trạng thái: {statusFilter}.</span>}
          </div>
          <table>
            <thead><tr><th>Thành viên</th>{months.map((mo) => <th key={mo} className="text-center">T{mo}</th>)}</tr></thead>
            <tbody>
              {visibleMembers.map((m) => {
                const pt = m.price_type_id ? priceTypeMap.get(m.price_type_id) : null;
                return (
                  <tr key={m.id} className={m.status === 'Đã nghỉ' ? 'opacity-60' : ''}>
                    <td className="font-semibold whitespace-nowrap">
                      {m.name}
                      {m.status === 'Đã nghỉ' && <span className="text-ink/40 font-normal"> (đã nghỉ)</span>}
                      {pt && <span className="block text-[11px] text-ink/40 font-normal">{pt.label} · {fmtYen(pt.amount)}</span>}
                    </td>
                    {months.map((mo) => {
                      const v = duesMap.get(`${m.id}-${mo}`) || '';
                      const def = v ? symbolMap.get(v) : null;
                      const cls = !v ? 'bg-black/5 text-ink/20' : def?.counts ? 'bg-goodBg text-good' : 'bg-dangerBg text-danger';
                      return (
                        <td key={mo} className="text-center">
                          <button
                            disabled={!canEdit || pending}
                            onClick={() => act(() => cycleDue(year, m.id, mo, v))}
                            title={def?.label || ''}
                            className={`w-7 h-6 rounded font-bold text-xs ${cls}`}
                          >{v || '·'}</button>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
              {!visibleMembers.length && <tr><td colSpan={13} className="text-center text-ink/50 py-6">Chưa có thành viên.</td></tr>}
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
          statusFilter={statusFilter} setStatusFilter={setStatusFilter}
          monthFilter={monthFilter} setMonthFilter={setMonthFilter}
          searchQuery={searchQuery} setSearchQuery={setSearchQuery}
          year={year} canEdit={canEdit} pending={pending} act={act}
        />
      )}
    </div>
  );
}

function SettingsPanel({
  duesPriceTypes, dueSymbols, pending, act,
}: { duesPriceTypes: DuesPriceType[]; dueSymbols: DueSymbol[]; pending: boolean; act: (fn: () => Promise<any>) => void }) {
  const [prices, setPrices] = useState<DuesPriceType[]>(duesPriceTypes.length ? duesPriceTypes : [{ id: '', label: '', amount: 0 }]);
  const [symbols, setSymbols] = useState<DueSymbol[]>(dueSymbols.length ? dueSymbols : [{ code: '', label: '', counts: true }]);

  return (
    <div className="card flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <h2 className="font-bold text-sm">Các loại đơn giá quỹ lớp</h2>
        <p className="text-xs text-ink/50">Mỗi thành viên được gán 1 loại đơn giá (ở trang Thành viên). Đổi số tiền ở đây chỉ áp dụng cho các lần đánh dấu MỚI — không ảnh hưởng số liệu các tháng đã đóng trước đó.</p>
        {prices.map((p, i) => (
          <div key={i} className="grid sm:grid-cols-4 gap-2 items-end">
            <label className="field text-xs">Mã<input value={p.id} onChange={(e) => setPrices(prices.map((x, j) => j === i ? { ...x, id: e.target.value } : x))} placeholder="vd: family2" /></label>
            <label className="field text-xs sm:col-span-2">Tên hiển thị<input value={p.label} onChange={(e) => setPrices(prices.map((x, j) => j === i ? { ...x, label: e.target.value } : x))} placeholder="vd: Gia đình (2 bé)" /></label>
            <label className="field text-xs">Số tiền (¥/tháng)<input type="number" value={p.amount} onChange={(e) => setPrices(prices.map((x, j) => j === i ? { ...x, amount: Number(e.target.value) } : x))} /></label>
            <button className="btn btn-sm btn-danger w-fit" onClick={() => setPrices(prices.filter((_, j) => j !== i))}>Xoá</button>
          </div>
        ))}
        <div className="flex gap-2">
          <button className="btn btn-sm" onClick={() => setPrices([...prices, { id: '', label: '', amount: 0 }])}>+ Thêm loại đơn giá</button>
          <button className="btn btn-primary btn-sm" disabled={pending} onClick={() => act(() => saveDuesPriceTypes(prices))}>Lưu đơn giá</button>
        </div>
      </div>

      <div className="flex flex-col gap-2 border-t pt-4">
        <h2 className="font-bold text-sm">Ký hiệu đánh dấu đóng quỹ</h2>
        <p className="text-xs text-ink/50">Ký hiệu được bấm vòng qua lần lượt theo thứ tự danh sách bên dưới. &quot;Tính tiền&quot;: khi đánh dấu, số tiền theo đơn giá của thành viên sẽ được cộng vào thu quỹ (vd: Đã đóng); bỏ tích nếu ký hiệu không tính tiền (vd: Chưa đóng, Miễn phí).</p>
        {symbols.map((s, i) => (
          <div key={i} className="grid sm:grid-cols-5 gap-2 items-end">
            <label className="field text-xs">Ký hiệu<input value={s.code} maxLength={8} onChange={(e) => setSymbols(symbols.map((x, j) => j === i ? { ...x, code: e.target.value } : x))} placeholder="vd: M" /></label>
            <label className="field text-xs sm:col-span-2">Ý nghĩa<input value={s.label} onChange={(e) => setSymbols(symbols.map((x, j) => j === i ? { ...x, label: e.target.value } : x))} placeholder="vd: Miễn phí" /></label>
            <label className="flex items-center gap-1.5 text-xs font-bold text-ink/60">
              <input type="checkbox" checked={s.counts} onChange={(e) => setSymbols(symbols.map((x, j) => j === i ? { ...x, counts: e.target.checked } : x))} /> Tính tiền
            </label>
            <button className="btn btn-sm btn-danger w-fit" onClick={() => setSymbols(symbols.filter((_, j) => j !== i))}>Xoá</button>
          </div>
        ))}
        <div className="flex gap-2">
          <button className="btn btn-sm" onClick={() => setSymbols([...symbols, { code: '', label: '', counts: false }])}>+ Thêm ký hiệu</button>
          <button className="btn btn-primary btn-sm" disabled={pending} onClick={() => act(() => saveDueSymbols(symbols))}>Lưu ký hiệu</button>
        </div>
      </div>
    </div>
  );
}

function MoneySection({
  table, rows, people, personFilter, setPersonFilter, statusFilter, setStatusFilter,
  monthFilter, setMonthFilter, searchQuery, setSearchQuery, year, canEdit, pending, act,
}: {
  table: 'expenses' | 'income'; rows: MoneyEntry[]; people: string[];
  personFilter: string; setPersonFilter: (v: string) => void;
  statusFilter: string; setStatusFilter: (v: string) => void;
  monthFilter: string; setMonthFilter: (v: string) => void;
  searchQuery: string; setSearchQuery: (v: string) => void;
  year: number;
  canEdit: boolean; pending: boolean; act: (fn: () => Promise<any>) => void;
}) {
  const label = table === 'expenses' ? 'khoản chi' : 'khoản thu khác';
  const total = rows.reduce((s, r) => s + Number(r.amount), 0);
  const [editingId, setEditingId] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-3">
      {canEdit && (
        <div className="card no-print">
          <h2 className="font-bold text-sm mb-2">+ Thêm {label} (năm {year})</h2>
          <form
            id={`mf-${table}`}
            action={(fd) => act(async () => { await addMoney(table, fd); (document.getElementById(`mf-${table}`) as HTMLFormElement)?.reset(); })}
            className="grid sm:grid-cols-5 gap-2 items-end"
          >
            <input type="hidden" name="year" value={year} />
            <label className="field text-xs sm:col-span-2">Nội dung<input name="content" required /></label>
            <label className="field text-xs">Người<input name="person" /></label>
            <label className="field text-xs">{table === 'expenses' ? 'Ngày chi' : 'Ngày thu'}<input type="date" name="happened_on" required /></label>
            <label className="field text-xs">Số tiền (¥)<input name="amount" type="number" required /></label>
            <label className="field text-xs sm:col-span-4">Ghi chú<input name="note" /></label>
            <button className="btn btn-primary" disabled={pending}>Thêm</button>
          </form>
        </div>
      )}
      <div className="card">
        <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
          <input
            className="rounded-lg border border-black/15 px-2 py-1.5 text-sm no-print"
            placeholder={`🔎 Tìm ${label}…`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <select className="rounded-lg border border-black/15 px-2 py-1.5 text-sm no-print" value={monthFilter} onChange={(e) => setMonthFilter(e.target.value)} title="Lọc theo tháng (dựa trên ngày đã nhập)">
            <option value="all">Tất cả tháng</option>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((mo) => <option key={mo} value={mo}>Tháng {mo}</option>)}
          </select>
          <select className="rounded-lg border border-black/15 px-2 py-1.5 text-sm no-print" value={personFilter} onChange={(e) => setPersonFilter(e.target.value)}>
            <option value="all">Tất cả người</option>
            {people.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          <select className="rounded-lg border border-black/15 px-2 py-1.5 text-sm no-print" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} title="Lọc theo trạng thái của người đứng tên (nếu trùng tên thành viên)">
            <option value="all">Tất cả trạng thái</option>
            <option value="Đang tập">Đang tập</option>
            <option value="Tạm nghỉ">Tạm nghỉ</option>
            <option value="Về VN">Về VN</option>
            <option value="Đã nghỉ">Đã nghỉ</option>
          </select>
          <span className="hidden print:inline text-xs text-ink/60">
            {searchQuery.trim() && `Tìm: "${searchQuery.trim()}". `}
            {monthFilter !== 'all' && `Tháng: ${monthFilter}. `}
            {personFilter !== 'all' && `Người: ${personFilter}. `}
            {statusFilter !== 'all' && `Trạng thái: ${statusFilter}.`}
          </span>
          <div className="font-bold text-sm">Tổng (năm {year}{monthFilter !== 'all' ? `, tháng ${monthFilter}` : ''}): {fmtYen(total)}</div>
        </div>
        <div className="overflow-x-auto">
          <table>
            <thead><tr><th>Ngày</th><th>Nội dung</th><th>Người</th><th>Số tiền</th><th>Ghi chú</th>{canEdit && <th className="no-print"></th>}</tr></thead>
            <tbody>
              {rows.map((r) =>
                canEdit && editingId === r.id ? (
                  <EditMoneyRow
                    key={r.id}
                    row={r}
                    table={table}
                    pending={pending}
                    act={act}
                    onDone={() => setEditingId(null)}
                  />
                ) : (
                  <tr key={r.id}>
                    <td>{fmtDateVN(r.happened_on)}</td>
                    <td>{r.content}</td>
                    <td>{r.person || '—'}</td>
                    <td>{fmtYen(r.amount)}</td>
                    <td>{r.note || '—'}</td>
                    {canEdit && (
                      <td className="no-print">
                        <div className="flex gap-1">
                          <button className="btn btn-sm" disabled={pending} onClick={() => setEditingId(r.id)}>Sửa</button>
                          <button className="btn btn-sm btn-danger" disabled={pending} onClick={() => act(async () => { if (confirm('Xoá dòng này?')) await deleteMoney(table, r.id); })}>Xoá</button>
                        </div>
                      </td>
                    )}
                  </tr>
                )
              )}
              {!rows.length && <tr><td colSpan={canEdit ? 6 : 5} className="text-center text-ink/50 py-6">Chưa có dữ liệu.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

const CELL_INPUT = 'w-full rounded-lg border border-black/15 px-2 py-1 text-sm';

function EditMoneyRow({
  row, table, pending, act, onDone,
}: {
  row: MoneyEntry; table: 'expenses' | 'income'; pending: boolean;
  act: (fn: () => Promise<any>) => void; onDone: () => void;
}) {
  const [content, setContent] = useState(row.content);
  const [person, setPerson] = useState(row.person || '');
  const [happenedOn, setHappenedOn] = useState(row.happened_on || '');
  const [amount, setAmount] = useState(String(row.amount));
  const [note, setNote] = useState(row.note || '');

  function save() {
    act(async () => {
      await updateMoney(table, row.id, { content, person, happened_on: happenedOn, amount: Number(amount) || 0, note });
      onDone();
    });
  }

  return (
    <tr className="bg-black/[0.03]">
      <td><input type="date" className={CELL_INPUT} value={happenedOn} onChange={(e) => setHappenedOn(e.target.value)} required /></td>
      <td><input className={CELL_INPUT} value={content} onChange={(e) => setContent(e.target.value)} required /></td>
      <td><input className={CELL_INPUT} value={person} onChange={(e) => setPerson(e.target.value)} /></td>
      <td><input type="number" className={CELL_INPUT} value={amount} onChange={(e) => setAmount(e.target.value)} required /></td>
      <td><input className={CELL_INPUT} value={note} onChange={(e) => setNote(e.target.value)} /></td>
      <td className="no-print">
        <div className="flex gap-1">
          <button
            className="btn btn-sm btn-primary"
            disabled={pending || !content.trim() || !happenedOn}
            onClick={save}
          >
            Lưu
          </button>
          <button className="btn btn-sm" disabled={pending} onClick={onDone}>Huỷ</button>
        </div>
      </td>
    </tr>
  );
}
