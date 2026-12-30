import { redirect } from 'next/navigation';
import { getSessionProfile, isStaff } from '@/lib/auth';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getSessionProfile();
  if (!session || !isStaff(session.profile.role)) redirect('/');
  return <>{children}</>;
}
