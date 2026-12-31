'use client';

import { useTransition, useState } from 'react';
import type { RegistrationLead } from '@/lib/types';
import { deleteRegistration } from './actions';

function fmtDate(s: string | null) {
  if (!s) return '—';
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? s : d.toLocaleDateString('vi-VN');
}

export default function DangKyClient({ leads, canDelete }: { leads: RegistrationLead[]; canDelete: boolean }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState('');

  function remove(id: string) {
    if (!confirm('Xoá đăng ký này?')) return;
    start(async () => {
      setError('');
      try { await deleteRegistration(id); } catch (e: any) { setError(e.message); }
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-extrabold text-lg">Đăng ký tập thử mới</h1>
      <p className="text-sm text-ink/60 -mt-2">
        Danh sách người điền hộp đăng ký ở trang Giới thiệu. Mới nhất hiển thị trước.
      </p>
      {error && <p className="text-sm text-danger">{error}</p>}

      {!leads.length ? (
        <p className="text-ink/50">Chưa có đăng ký nào.</p>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-ink/50 border-b border-black/10">
                <th className="py-2 pr-3">Thời gian</th>
                <th className="py-2 pr-3">Họ và tên</th>
                <th className="py-2 pr-3">Ngày sinh</th>
                <th className="py-2 pr-3">Điện thoại</th>
                <th className="py-2 pr-3">Email</th>
                <th className="py-2 pr-3">Facebook</th>
                {canDelete && <th className="py-2 pr-3"></th>}
              </tr>
            </thead>
            <tbody>
              {leads.map((l) => (
                <tr key={l.id} className="border-b border-black/5 last:border-0">
                  <td className="py-2 pr-3 whitespace-nowrap text-ink/60">{new Date(l.created_at).toLocaleString('vi-VN')}</td>
                  <td className="py-2 pr-3 font-semibold">{l.full_name}</td>
                  <td className="py-2 pr-3">{fmtDate(l.dob)}</td>
                  <td className="py-2 pr-3">{l.phone ? <a className="text-navy underline" href={`tel:${l.phone}`}>{l.phone}</a> : '—'}</td>
                  <td className="py-2 pr-3">{l.email ? <a className="text-navy underline" href={`mailto:${l.email}`}>{l.email}</a> : '—'}</td>
                  <td className="py-2 pr-3">
                    {l.facebook ? <a className="text-navy underline" href={l.facebook} target="_blank" rel="noopener noreferrer">Xem trang</a> : '—'}
                  </td>
                  {canDelete && (
                    <td className="py-2 pr-3">
                      <button className="btn btn-sm btn-danger" disabled={pending} onClick={() => remove(l.id)}>Xoá</button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
