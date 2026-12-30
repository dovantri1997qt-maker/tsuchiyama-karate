import { redirect } from 'next/navigation';
import { getSessionProfile } from '@/lib/auth';

export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const session = await getSessionProfile();
  if (!session) redirect('/dang-nhap');
  return <>{children}</>;
}
