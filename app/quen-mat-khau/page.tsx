import type { Metadata } from 'next';
import RequestResetForm from './RequestResetForm';

export const metadata: Metadata = { title: 'Quên mật khẩu', robots: { index: false, follow: false } };

export default function QuenMatKhauPage() {
  return <RequestResetForm />;
}
