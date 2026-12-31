'use client';

import { useFormState, useFormStatus } from 'react-dom';
import { setNewPassword } from './actions';

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button className="btn btn-primary w-full" type="submit" disabled={pending}>
      {pending ? 'Đang lưu…' : 'Đặt mật khẩu mới'}
    </button>
  );
}

export default function ResetPasswordForm() {
  const [state, formAction] = useFormState(setNewPassword, {});
  return (
    <form action={formAction} className="card max-w-sm mx-auto mt-10 flex flex-col gap-3">
      <h1 className="text-lg font-extrabold text-center mb-1">Đặt mật khẩu mới</h1>
      <label className="field">
        Mật khẩu mới
        <input name="password" type="password" required autoComplete="new-password" placeholder="Ít nhất 6 ký tự" />
      </label>
      <label className="field">
        Nhập lại mật khẩu mới
        <input name="confirm" type="password" required autoComplete="new-password" />
      </label>
      {state?.error && <p className="text-sm text-danger font-semibold">{state.error}</p>}
      <SubmitButton />
    </form>
  );
}
