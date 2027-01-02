import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { getSessionProfile, isAdmin } from '@/lib/auth';
import { getCustomLogoUrl } from '@/lib/siteLogo';
import LogoClient from './LogoClient';

export const dynamic = 'force-dynamic';

// Trang quản trị nội bộ — không cho Google thu thập.
export const metadata: Metadata = { title: 'Đổi logo app', robots: { index: false, follow: false } };

export default async function LogoAdminPage() {
  const session = await getSessionProfile();
  // Chỉ admin — không phải HLV — được đổi logo app (thương hiệu chung của cả website).
  if (!session || !isAdmin(session.profile.role)) redirect('/tai-khoan');

  const currentLogoUrl = await getCustomLogoUrl();
  return <LogoClient currentLogoUrl={currentLogoUrl} />;
}
