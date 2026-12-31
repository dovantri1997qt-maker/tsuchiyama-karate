'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useFormState, useFormStatus } from 'react-dom';
import { requestPasswordReset, confirmPasswordReset, type RequestState, type ConfirmState } from './actions';

function RequestSubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button className="btn btn-primary w-full" type="submit" disabled={pending}>
      {pending ? 'Đang gửi…' : 'Gửi mã xác nhận'}
    </button>
  );
}

function ConfirmSubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button className="btn btn-primary w-full" type="submit" disabled={pending}>
      {pending ? 'Đang xử lý…' : 'Đặt mật khẩu mới'}
    </button>
  );
}

export default function RequestResetForm() {
  const [requestState, requestAction] = useFormState<RequestState, FormData>(requestPasswordReset, {});
  const [confirmState, confirmAction] = useFormState<ConfirmState, FormData>(confirmPasswordReset, {});
  const [email, setEmail] = useState('');

  if (requestState?.ok && requestState.email) {
    return (
      <form action={confirmAction} className="card max-w-sm mx-auto mt-10 flex flex-col gap-3">
        <h1 className="text-lg font-extrabold text-center mb-1">Nhập mã xác nhận</h1>
        <p className="text-sm text-ink/60 text-center -mt-1">
          Mình đã gửi một email chứa <b>mã gồm 6 số</b> tới <b>{requestState.email}</b>. Mở hộp thư (kể cả mục spam),
          lấy mã đó rồi điền vào bên dưới cùng mật khẩu mới.
        </p>
        <input type="hidden" name="email" value={requestState.email} />
        <label className="field">
          Mã xác nhận (6 số)
          <input name="token" type="text" inputMode="numeric" maxLength={6} required autoComplete="one-time-code" />
        </label>
        <label className="field">
          Mật khẩu mới
          <input name="password" type="password" required autoComplete="new-password" placeholder="Ít nhất 6 ký tự" />
        </label>
        <label className="field">
          Nhập lại mật khẩu mới
          <input name="confirm" type="password" required autoComplete="new-password" />
        </label>
        {confirmState?.error && <p className="text-sm text-danger font-semibold">{confirmState.error}</p>}
        <ConfirmSubmitButton />
        <p className="text-xs text-center">
          Chưa nhận được mã?{' '}
          <Link href="/quen-mat-khau" className="text-navy underline">
            Gửi lại từ đầu
          </Link>
        </p>
      </form>
    );
  }

  return (
    <form action={requestAction} className="card max-w-sm mx-auto mt-10 flex flex-col gap-3">
      <h1 className="text-lg font-extrabold text-center mb-1">Quên mật khẩu</h1>
      <p className="text-sm text-ink/60 text-center -mt-1">
        Nhập email đăng nhập của bạn, hệ thống sẽ gửi một mã xác nhận gồm 6 số để đặt lại mật khẩu.
      </p>
      <label className="field">
        Email
        <input
          name="email"
          type="email"
          required
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </label>
      {requestState?.error && <p className="text-sm text-danger font-semibold">{requestState.error}</p>}
      <RequestSubmitButton />
      <p className="text-xs text-center">
        <Link href="/dang-nhap" className="text-navy underline">
          ← Quay lại đăng nhập
        </Link>
      </p>
    </form>
  );
}
