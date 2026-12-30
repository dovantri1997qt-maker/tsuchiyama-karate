import type { ReactNode } from 'react';
import { createClient } from '@/lib/supabase/server';
import type { Post } from '@/lib/types';
import { fmtDateVN } from '@/lib/format';
import { isStaff, getSessionProfile } from '@/lib/auth';
import Link from 'next/link';
import { HOME_BLOCKS, resolveOrder, type PageLayoutSettings } from '@/lib/pageLayout';
import { SITE_URL, SITE_NAME, SITE_DESCRIPTION } from '@/lib/site';

export const dynamic = 'force-dynamic';

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'SportsActivityLocation',
  name: SITE_NAME,
  description: SITE_DESCRIPTION,
  url: SITE_URL,
  sport: 'Karate',
};

type HomeContent = {
  hero_eyebrow?: string;
  hero_title?: string;
  hero_image?: string | null;
  group_photo?: string | null;
  intro_heading?: string;
  intro_body?: string;
  intro_cta_text?: string;
  training_photo?: string | null;
  cta2_heading?: string;
  cta2_body?: string;
  cta2_button_text?: string;
  connect_heading?: string;
  connect_button_text?: string;
};

type Coach = {
  name?: string;
  belt?: string;
  bio?: string;
  photo_url?: string | null;
  facebook?: string;
  tiktok?: string;
  phone?: string;
  email?: string;
};

function PhotoBlock({ src, alt }: { src?: string | null; alt: string }) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} className="w-full aspect-[16/9] object-cover rounded-2xl" />;
  }
  return (
    <div className="w-full aspect-[16/9] rounded-2xl border-2 border-dashed border-black/15 bg-black/[0.03] flex flex-col items-center justify-center gap-1 text-ink/35">
      <span className="text-3xl">🥋</span>
      <span className="text-xs font-semibold">Ảnh sẽ được cập nhật</span>
    </div>
  );
}

function SocialIcons({ c }: { c: Coach }) {
  const items: { href: string; label: string; icon: string }[] = [];
  if (c.facebook) items.push({ href: c.facebook, label: 'Facebook', icon: 'f' });
  if (c.tiktok) items.push({ href: c.tiktok, label: 'TikTok', icon: '♪' });
  if (c.phone) items.push({ href: `tel:${c.phone}`, label: 'Gọi điện', icon: '☎' });
  if (c.email) items.push({ href: `mailto:${c.email}`, label: 'Email', icon: '✉' });
  if (!items.length) return null;
  return (
    <div className="flex gap-2 justify-center mt-1">
      {items.map((it) => (
        <a
          key={it.label}
          href={it.href}
          target={it.href.startsWith('http') ? '_blank' : undefined}
          rel={it.href.startsWith('http') ? 'noopener noreferrer' : undefined}
          title={it.label}
          className="w-8 h-8 rounded-full border border-black/15 flex items-center justify-center text-sm text-ink/60 hover:border-navy hover:text-navy flex-none"
        >
          {it.icon}
        </a>
      ))}
    </div>
  );
}

export default async function HomePage() {
  const supabase = createClient();
  const [{ data: posts }, { data: contentRows }] = await Promise.all([
    supabase.from('posts').select('*').order('created_at', { ascending: false }).limit(3),
    supabase.from('site_content').select('key,value'),
  ]);
  const map = Object.fromEntries((contentRows || []).map((r) => [r.key, r.value])) as Record<string, any>;
  const home: HomeContent = map.home || {};
  const coaches: Coach[] = map.coaches || [];

  const layout: PageLayoutSettings = map.page_layout || {};
  const homeOrder = resolveOrder(HOME_BLOCKS.map((b) => b.id), layout.home?.order);
  const homeHidden = new Set(layout.home?.hidden || []);

  const session = await getSessionProfile();
  const staff = isStaff(session?.profile.role);

  const blocks: Record<string, ReactNode> = {
    hero: (
      <section
        key="hero"
        className="relative rounded-2xl text-white text-center py-16 sm:py-24 px-4 overflow-hidden bg-gradient-to-br from-navy to-navyDark"
        style={home.hero_image ? { backgroundImage: `url(${home.hero_image})`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined}
      >
        {home.hero_image && <div className="absolute inset-0 bg-navyDark/70" />}
        <span className="absolute -right-4 -top-8 text-[200px] font-extrabold text-white/[0.06] select-none leading-none pointer-events-none">空手</span>
        <div className="relative">
          <p className="text-xs font-bold tracking-[0.25em] text-gold mb-3">{home.hero_eyebrow || 'VÕ ĐƯỜNG CỦA CHÚNG TA'}</p>
          <h1 className="text-3xl sm:text-5xl font-extrabold">{home.hero_title || 'TSUCHIYAMA KARATE'}</h1>
        </div>
      </section>
    ),
    group_photo: <PhotoBlock key="group_photo" src={home.group_photo} alt="Toàn đội Tsuchiyama Karate" />,
    intro: (
      <section key="intro" className="max-w-3xl flex flex-col gap-3">
        <h2 className="text-xl sm:text-2xl font-extrabold">
          {home.intro_heading || 'Rèn luyện ý chí, kỷ luật qua từng đòn thế Karate truyền thống'}
        </h2>
        <p className="text-ink/80 whitespace-pre-wrap leading-relaxed">
          {home.intro_body || 'Tsuchiyama Karate là nơi rèn luyện võ thuật truyền thống cho cộng đồng người Việt tại Nhật Bản.'}
        </p>
        <Link href="/gioi-thieu#dang-ky" className="btn btn-primary w-fit mt-1">
          {home.intro_cta_text || 'Đăng ký tập thử ngay'}
        </Link>
      </section>
    ),
    coaches: (
      <section key="coaches">
        <h2 className="text-xl sm:text-2xl font-extrabold text-center mb-5">Giới thiệu đội ngũ HLV</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          {coaches.length ? (
            coaches.map((c, i) => (
              <div key={i} className="card flex flex-col items-center text-center gap-2">
                <div className="w-24 h-24 rounded-full bg-black/5 overflow-hidden flex items-center justify-center text-3xl flex-none">
                  {c.photo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={c.photo_url} alt={c.name || ''} className="w-full h-full object-cover" />
                  ) : '🥋'}
                </div>
                <div>
                  <h3 className="font-extrabold">{c.name}</h3>
                  {c.belt && <p className="text-xs text-gold font-bold uppercase tracking-wide mt-0.5">{c.belt}</p>}
                  {c.bio && <p className="text-sm text-ink/70 mt-1">{c.bio}</p>}
                </div>
                <SocialIcons c={c} />
              </div>
            ))
          ) : (
            <p className="text-ink/50 text-center col-span-full">(chưa có thông tin HLV)</p>
          )}
        </div>
      </section>
    ),
    training_photo: <PhotoBlock key="training_photo" src={home.training_photo} alt="Buổi tập Tsuchiyama Karate" />,
    cta2: (
      <section key="cta2" className="max-w-3xl flex flex-col gap-3">
        <h2 className="text-xl sm:text-2xl font-extrabold">
          {home.cta2_heading || 'Hãy cùng bắt đầu hành trình võ đạo của bạn!'}
        </h2>
        <p className="text-ink/80">
          {home.cta2_body || 'Đăng ký tập thử miễn phí ngay hôm nay để rèn luyện sức khỏe, trau dồi kỹ thuật tự vệ và hòa mình vào cộng đồng Karate đầy nhiệt huyết.'}
        </p>
        <Link href="/gioi-thieu#dang-ky" className="btn btn-primary w-fit">
          {home.cta2_button_text || 'Xem cách đăng ký'}
        </Link>
      </section>
    ),
    connect: (
      <section key="connect" className="card bg-navy text-white border-none text-center flex flex-col items-center gap-3 py-10">
        <h2 className="text-lg sm:text-xl font-extrabold tracking-wide">
          {home.connect_heading || 'HÃY KẾT NỐI VỚI NHAU NHÉ!'}
        </h2>
        <Link href="/gioi-thieu#dang-ky" className="btn bg-gold text-[#1a1200] border-none font-bold">
          {home.connect_button_text || 'Đi đến phần đăng ký'}
        </Link>
      </section>
    ),
    recent_posts: (
      <section key="recent_posts" className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl sm:text-2xl font-extrabold">Hoạt động gần đây</h2>
          <Link href="/hoat-dong" className="text-sm font-semibold text-navy hover:underline flex-none">Xem tất cả →</Link>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(posts as Post[] | null)?.length ? (
            (posts as Post[]).map((p) => (
              <Link key={p.id} href={`/hoat-dong/${p.id}`} className="card flex flex-col gap-2 hover:-translate-y-0.5 transition">
                {p.image_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.image_url} alt={p.title || ''} className="w-full aspect-[4/3] object-cover rounded-xl" />
                )}
                <h3 className="font-bold text-sm">{p.title}</h3>
                {p.body && <p className="text-sm text-ink/70 whitespace-pre-wrap line-clamp-3">{p.body}</p>}
                <div className="text-xs text-ink/40">{fmtDateVN(p.created_at.slice(0, 10))}</div>
              </Link>
            ))
          ) : (
            <div className="card col-span-full text-center text-ink/50">Chưa có hoạt động nào được đăng.</div>
          )}
        </div>
      </section>
    ),
  };

  return (
    <div className="flex flex-col gap-10">
      {/* Dữ liệu có cấu trúc giúp Google hiểu đây là một câu lạc bộ/võ đường thể thao */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {staff && (
        <div className="card bg-infoBg text-info text-sm font-semibold flex items-center justify-between flex-wrap gap-2">
          Bạn đang xem với quyền chỉnh sửa.
          <Link href="/quan-tri/noi-dung" className="btn btn-sm btn-primary">Sửa nội dung Trang chủ</Link>
        </div>
      )}

      {homeOrder.filter((id) => !homeHidden.has(id)).map((id) => blocks[id])}
    </div>
  );
}
