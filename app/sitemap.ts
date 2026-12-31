import type { MetadataRoute } from 'next';
import { createClient } from '@/lib/supabase/server';
import { SITE_URL } from '@/lib/site';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = createClient();
  const { data: posts } = await supabase
    .from('posts')
    .select('id,created_at')
    .order('created_at', { ascending: false });

  const staticPages: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE_URL}/gioi-thieu`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE_URL}/hoat-dong`, changeFrequency: 'daily', priority: 0.8 },
    { url: `${SITE_URL}/lich-tap`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITE_URL}/tai-lieu`, changeFrequency: 'monthly', priority: 0.6 },
    // Lưu ý: không đưa /thanh-vien vào sitemap vì trang đó hiển thị thông tin cá nhân của từng thành viên.
  ];

  const postPages: MetadataRoute.Sitemap = (posts || []).map((p) => ({
    url: `${SITE_URL}/hoat-dong/${p.id}`,
    lastModified: p.created_at ? new Date(p.created_at) : undefined,
    changeFrequency: 'monthly',
    priority: 0.5,
  }));

  return [...staticPages, ...postPages];
}
