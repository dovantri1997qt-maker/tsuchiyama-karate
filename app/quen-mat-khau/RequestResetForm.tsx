'use client';

import Link from 'next/link';
import { useFormState, useFormStatus } from 'react-dom';
import { requestPasswordReset } from './actions';

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button className="btn btn-primary w-full" type="submit" disabled={pending}>
      {pending ? 'Đang gửi…' : 'Gửi email đặt lại mật khẩu'}
    </button>
  );
}

export default function RequestResetForm() {
  const [state, formAction] = useFormState(requestPasswordReset, {});

  if (state?.ok) {
    return (
      <div className="card max-w-sm mx-auto mt-10 flex flex-col gap-2">
        <h1 className="text-lg font-extrabold text-center mb-1">Kiểm tra email của bạn</h1>
        <p className="text-sm text-ink/70 text-center">
          Nếu email đó có tài khoản trên hệ thống, một email đặt lại mật khẩu đã được gửi tới. Vui lòng kiểm tra hộp
          thư (kể cả mục spam) và bấm vào liên kết trong email để đặt mật khẩu mới.
        </p>
        <Link href="/dang-nhap" className="text-sm text-navy underline text-center mt-1">
          ← Quay lại đăng nhập
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="card max-w-sm mx-auto mt-10 flex flex-col gap-3">
      <h1 className="text-lg font-extrabold text-center mb-1">Quên mật khẩu</h1>
      <p className="text-sm text-ink/60 text-center -mt-1">
        Nhập email đăng nhập của bạn, hệ thống sẽ gửi một liên kết để đặt lại mật khẩu.
      </p>
      <label className="field">
        Email
        <input name="email" type="email" required autoComplete="username" />
      </label>
      {state?.error && <p className="text-sm text-danger font-semibold">{state.error}</p>}
      <SubmitButton />
      <p className="text-xs text-center">
        <Link href="/dang-nhap" className="text-navy underline">← Quay lại đăng nhập</Link>
      </p>
    </form>
  );
}
