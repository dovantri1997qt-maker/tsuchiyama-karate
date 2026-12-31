'use client';

import Link from 'next/link';
import { useFormState, useFormStatus } from 'react-dom';
import { signIn } from './actions';

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button className="btn btn-primary w-full" type="submit" disabled={pending}>
      {pending ? 'Đang đăng nhập…' : 'Đăng nhập'}
    </button>
  );
}

export default function LoginForm() {
  const [state, formAction] = useFormState(signIn, {});
  return (
    <form action={formAction} className="card max-w-sm mx-auto mt-10 flex flex-col gap-3">
      <h1 className="text-lg font-extrabold text-center mb-1">Đăng nhập thành viên</h1>
      <label className="field">
        Email
        <input name="email" type="email" required autoComplete="username" />
      </label>
      <label className="field">
        Mật khẩu
        <input name="password" type="password" required autoComplete="current-password" />
      </label>
      {state?.error && <p className="text-sm text-danger font-semibold">{state.error}</p>}
      <SubmitButton />
      <p className="text-xs text-center -mt-1">
        <Link href="/quen-mat-khau" className="text-navy underline">Quên mật khẩu?</Link>
      </p>
      <p className="text-xs text-ink/50 text-center">
        Chưa có tài khoản? Liên hệ admin của võ đường để được cấp tài khoản.
      </p>
    </form>
  );
}
