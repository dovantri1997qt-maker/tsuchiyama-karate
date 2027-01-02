import type { Metadata, Viewport } from 'next';
import { Be_Vietnam_Pro } from 'next/font/google';
import TopNav from '@/components/TopNav';
import PresenceHeartbeat from '@/components/PresenceHeartbeat';
import ServiceWorkerRegister from '@/components/ServiceWorkerRegister';
import { SITE_URL, SITE_NAME, SITE_DESCRIPTION } from '@/lib/site';
import './globals.css';

const beVietnam = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-be-vietnam',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_NAME, template: `%s — ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  keywords: ['Tsuchiyama Karate', 'karate', 'võ đường', 'câu lạc bộ karate Nhật Bản', 'Karate-do Nhật Bản', 'người Việt tại Nhật'],
  openGraph: {
    type: 'website',
    locale: 'vi_VN',
    siteName: SITE_NAME,
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    url: SITE_URL,
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
  },
  robots: { index: true, follow: true },
  alternates: { canonical: '/' },
  appleWebApp: { capable: true, statusBarStyle: 'default', title: 'Tsuchiyama' },
};

// Màu thanh trạng thái/thanh địa chỉ khi cài thành app trên điện thoại.
export const viewport: Viewport = { themeColor: '#1e3a5f' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={beVietnam.variable}>
      <body className="font-sans bg-paper text-ink min-h-screen flex flex-col">
        <ServiceWorkerRegister />
        <PresenceHeartbeat />
        <TopNav />
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6">{children}</main>
        <footer className="text-center text-xs text-ink/40 py-6 no-print">Tsuchiyama Karate</footer>
      </body>
    </html>
  );
}
