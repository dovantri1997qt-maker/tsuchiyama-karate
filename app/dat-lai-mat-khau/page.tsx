import type { Metadata } from 'next';
import Link from 'next/link';
import { getSessionProfile } from '@/lib/auth';
import ResetPasswordForm from './ResetPasswordForm';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Đặt lại mật khẩu', robots: { index: false, follow: false } };

export default async function DatLaiMatKhauPage() {
  const session = await getSessionProfile();

  if (!session) {
    return (
      <div className="card max-w-sm mx-auto mt-10 flex flex-col gap-2">
        <h1 className="text-lg font-extrabold text-center mb-1">Liên kết đã hết hạn</h1>
        <p className="text-sm text-ink/70 text-center">
          Liên kết đặt lại mật khẩu không còn hợp lệ hoặc đã được dùng. Vui lòng yêu cầu một liên kết mới.
        </p>
        <Link href="/quen-mat-khau" className="btn btn-primary w-fit mx-auto mt-1">
          Yêu cầu lại
        </Link>
      </div>
    );
  }

  return <ResetPasswordForm />;
}
