import type { Metadata } from 'next';
import { Be_Vietnam_Pro } from 'next/font/google';
import TopNav from '@/components/TopNav';
import './globals.css';

const beVietnam = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-be-vietnam',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Tsuchiyama Karate',
  description: 'Võ đường & câu lạc bộ Tsuchiyama Karate — giới thiệu, hoạt động và quản lý thành viên.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={beVietnam.variable}>
      <body className="font-sans bg-paper text-ink min-h-screen flex flex-col">
        <TopNav />
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6">{children}</main>
        <footer className="text-center text-xs text-ink/40 py-6 no-print">Tsuchiyama Karate</footer>
      </body>
    </html>
  );
}
