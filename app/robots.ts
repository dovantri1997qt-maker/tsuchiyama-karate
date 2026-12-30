import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';

// Các trang quản trị / riêng tư không nên xuất hiện trên Google: quỹ lớp, danh sách thành viên nội bộ,
// trang quản trị, trang sinh nhật nội bộ, trang đăng xuất.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/quan-tri', '/quy', '/sinh-nhat', '/thanh-vien', '/dang-xuat'],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
