import type { MetadataRoute } from 'next';
import { SITE_NAME } from '@/lib/site';

// Next.js tự phục vụ file này ở /manifest.webmanifest và tự thêm thẻ <link rel="manifest">
// vào <head> — không cần khai báo tay ở layout.tsx.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_NAME,
    short_name: 'Tsuchiyama',
    description: 'Ứng dụng quản lý & tin tức của võ đường Tsuchiyama Karate.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait-primary',
    background_color: '#f4f1ea',
    theme_color: '#1e3a5f',
    lang: 'vi',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
