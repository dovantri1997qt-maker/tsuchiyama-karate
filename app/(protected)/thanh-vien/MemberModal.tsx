'use client';

import { useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { BELTS, STATUSES, type Member, type DuesPriceType } from '@/lib/types';
import { fmtDateVN } from '@/lib/format';
import { saveMember, deleteMember } from './actions';

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <div className="text-[11px] text-ink/40 font-semibold">{label}</div>
      <div className="text-sm">{value || '—'}</div>
    </div>
  );
}

export default function MemberModal({
  member, priceTypes, canEdit, onClose, messageAccountId, myUserId,
}: {
  member: Member | Partial<Member> | null; priceTypes: DuesPriceType[]; canEdit: boolean; onClose: () => void;
  messageAccountId?: string | null; myUserId?: string | null;
}) {
  const isNew = !member?.id;
  const ref = useRef<HTMLFormElement>(null);
  const [pending, start] = useTransition();
  const [error, setError] = useState('');
  const [preview, setPreview] = useState<string | null>(member?.photo_url || null);

  if (member === null) return null;

  // Chỉ hiện nút nhắn tin khi hồ sơ này có gắn tài khoản, và không phải tài khoản của chính mình.
  const canMessage = !!messageAccountId && messageAccountId !== myUserId;

  // Không có quyền chỉnh sửa (thành viên thường): chỉ xem thông tin, không có ô nhập/nút lưu/xoá.
  if (!canEdit) {
    const m = member as Member;
    return (
      <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4 no-print" onClick={onClose}>
        <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-auto" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-between px-5 py-4 border-b">
            <h3 className="font-extrabold">Hồ sơ thành viên</h3>
            <button className="btn btn-sm" onClick={onClose}>✕</button>
          </div>
          <div className="p-5 flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <div className="w-16 h-16 rounded-xl bg-black/5 flex items-center justify-center overflow-hidden flex-none font-extrabold text-xl text-ink/40">
                {m.photo_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={m.photo_url} alt="" className="w-full h-full object-cover" />
                ) : (m.name?.[0] || '?')}
              </div>
              <div>
                <div className="font-extrabold">{m.name}</div>
                <div className="text-xs text-ink/40">#{m.code} · {m.status}</div>
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-x-4 gap-y-3">
              <InfoRow label="Ngày sinh" value={fmtDateVN(m.dob)} />
              <InfoRow label="Giới tính" value={m.gender} />
              <InfoRow label="Phụ huynh" value={m.parent} />
              <InfoRow label="Số điện thoại" value={m.phone} />
              <InfoRow label="Facebook" value={m.facebook} />
              <InfoRow label="Cấp đai" value={m.belt} />
              <InfoRow label="Ngày vào" value={fmtDateVN(m.join_date)} />
              {m.leave_date && <InfoRow label="Ngày nghỉ" value={fmtDateVN(m.leave_date)} />}
            </div>
            {m.note && <InfoRow label="Ghi chú" value={<span className="whitespace-pre-wrap">{m.note}</span>} />}
            {m.achievements && <InfoRow label="Thành tích đạt được" value={<span className="whitespace-pre-wrap">{m.achievements}</span>} />}
            <div className="flex justify-between items-center pt-2">
              {canMessage ? (
                <Link href={`/tin-nhan/${messageAccountId}`} className="btn btn-primary btn-sm">✉️ Nhắn tin</Link>
              ) : <span />}
              <button className="btn" onClick={onClose}>Đóng</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4 no-print" onClick={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b">
          <h3 className="font-extrabold">{isNew ? 'Thêm thành viên' : 'Sửa thông tin'}</h3>
          <button className="btn btn-sm" onClick={onClose}>✕</button>
        </div>
        <form
          ref={ref}
          action={(fd) =>
            start(async () => {
              setError('');
              try {
                await saveMember(fd);
                onClose();
              } catch (e: any) {
                setError(e.message || 'Có lỗi xảy ra.');
              }
            })
          }
          className="p-5 flex flex-col gap-3"
        >
          <input type="hidden" name="id" defaultValue={member?.id || ''} />
          <input type="hidden" name="existing_photo_url" defaultValue={member?.photo_url || ''} />
          <div className="flex items-center gap-3">
            <div className="w-16 h-16 rounded-xl bg-black/5 flex items-center justify-center overflow-hidden flex-none">
              {preview ? <img src={preview} alt="" className="w-full h-full object-cover" /> : '📷'}
            </div>
            <input
              type="file" name="photo" accept="image/*"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) setPreview(URL.createObjectURL(f)); }}
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-3 field">
            <label className="sm:col-span-2">Họ và tên*
              <input name="name" defaultValue={member?.name || ''} required />
            </label>
            <label>Ngày sinh<input type="date" name="dob" defaultValue={member?.dob || ''} /></label>
            <label>Giới tính
              <select name="gender" defaultValue={member?.gender || 'Nam'}>
                <option>Nam</option><option>Nữ</option>
              </select>
            </label>
            <label>Phụ huynh<input name="parent" defaultValue={member?.parent || ''} /></label>
            <label>Số điện thoại<input name="phone" defaultValue={member?.phone || ''} /></label>
            <label>Facebook<input name="facebook" defaultValue={member?.facebook || ''} /></label>
            <label>Cấp đai
              <select name="belt" defaultValue={member?.belt || 'Trắng'}>
                {BELTS.map((b) => <option key={b}>{b}</option>)}
              </select>
            </label>
            <label>Ngày vào<input type="date" name="join_date" defaultValue={member?.join_date || ''} /></label>
            <label>Trạng thái
              <select name="status" defaultValue={member?.status || 'Đang tập'}>
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
            <label>Ngày nghỉ (nếu đã nghỉ)<input type="date" name="leave_date" defaultValue={member?.leave_date || ''} /></label>
            <label>Loại đơn giá quỹ lớp
              <select name="price_type_id" defaultValue={member?.price_type_id || priceTypes[0]?.id || ''}>
                {priceTypes.map((p) => <option key={p.id} value={p.id}>{p.label} ({p.amount.toLocaleString('vi-VN')}¥)</option>)}
              </select>
            </label>
          </div>
          <label className="field">Ghi chú<textarea name="note" rows={2} defaultValue={member?.note || ''} /></label>
          <label className="field">Thành tích đạt được
            <textarea name="achievements" rows={3} placeholder="VD: Giải Nhì Kata thiếu niên toàn Kobe 2025..." defaultValue={member?.achievements || ''} />
          </label>
          {error && <p className="text-sm text-danger font-semibold">{error}</p>}
          <div className="flex justify-between items-center pt-2">
            <div className="flex gap-2">
              {!isNew && (
                <button
                  type="button" className="btn btn-danger"
                  onClick={() => start(async () => {
                    if (confirm(`Xoá thành viên "${member?.name}"? Không thể hoàn tác.`)) {
                      try { await deleteMember(member!.id!); onClose(); } catch (e: any) { setError(e.message); }
                    }
                  })}
                >Xoá</button>
              )}
              {canMessage && (
                <Link href={`/tin-nhan/${messageAccountId}`} className="btn btn-sm">✉️ Nhắn tin</Link>
              )}
            </div>
            <div className="flex gap-2">
              <button type="button" className="btn" onClick={onClose}>Huỷ</button>
              <button type="submit" className="btn btn-primary" disabled={pending}>{pending ? 'Đang lưu…' : 'Lưu'}</button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
