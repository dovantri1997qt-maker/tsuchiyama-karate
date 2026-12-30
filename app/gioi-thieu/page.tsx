import type { ReactNode } from 'react';
import { createClient } from '@/lib/supabase/server';
import { isStaff, getSessionProfile } from '@/lib/auth';
import Link from 'next/link';
import RegistrationForm from './RegistrationForm';
import { ABOUT_BLOCKS, resolveOrder, type PageLayoutSettings } from '@/lib/pageLayout';
import type { Metadata } from 'next';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Giới thiệu',
  description: 'Giới thiệu võ đường Tsuchiyama Karate, các câu lạc bộ trực thuộc và cách đăng ký tham gia tập luyện.',
};

type DojoIntro = { title?: string; body?: string };
type Club = { name?: string; address?: string; schedule?: string; note?: string; image_url?: string | null };
type Coach = {
  name?: string; belt?: string; bio?: string; photo_url?: string | null;
  facebook?: string; tiktok?: string; phone?: string; email?: string;
};

function SocialIcons({ c }: { c: Coach }) {
  const items: { href: string; label: string; icon: string }[] = [];
  if (c.facebook) items.push({ href: c.facebook, label: 'Facebook', icon: 'f' });
  if (c.tiktok) items.push({ href: c.tiktok, label: 'TikTok', icon: '♪' });
  if (c.phone) items.push({ href: `tel:${c.phone}`, label: 'Gọi điện', icon: '☎' });
  if (c.email) items.push({ href: `mailto:${c.email}`, label: 'Email', icon: '✉' });
  if (!items.length) return null;
  return (
    <div className="flex gap-1.5 mt-1.5">
      {items.map((it) => (
        <a key={it.label} href={it.href} target={it.href.startsWith('http') ? '_blank' : undefined}
           rel={it.href.startsWith('http') ? 'noopener noreferrer' : undefined} title={it.label}
           className="w-6 h-6 rounded-full border border-black/15 flex items-center justify-center text-xs text-ink/60 hover:border-navy hover:text-navy flex-none">
          {it.icon}
        </a>
      ))}
    </div>
  );
}
type Registration = { steps?: string[]; contact_link?: string; map_address?: string };

export default async function AboutPage() {
  const supabase = createClient();
  const { data: rows } = await supabase.from('site_content').select('key,value');
  const map = Object.fromEntries((rows || []).map((r) => [r.key, r.value]));
  const dojo: DojoIntro = map.dojo_intro || {};
  const clubs: Club[] = map.clubs || [];
  const coaches: Coach[] = map.coaches || [];
  const reg: Registration = map.registration || {};

  const layout: PageLayoutSettings = map.page_layout || {};
  const aboutOrder = resolveOrder(ABOUT_BLOCKS.map((b) => b.id), layout.about?.order);
  // Mục Đội ngũ HLV đã có ở trang chủ nên mặc định ẩn ở đây để tránh trùng lặp, cho tới khi admin tự chỉnh lại bố cục.
  const aboutHidden = new Set(layout.about ? layout.about.hidden : ['coaches']);

  const session = await getSessionProfile();
  const staff = isStaff(session?.profile.role);

  const blocks: Record<string, ReactNode> = {
    dojo_intro: (
      <section key="dojo_intro" className="card">
        <h1 className="text-xl font-extrabold mb-2">{dojo.title || 'Giới thiệu võ đường'}</h1>
        <p className="text-ink/80 whitespace-pre-wrap">{dojo.body || '(chưa có nội dung)'}</p>
      </section>
    ),
    clubs: (
      <section key="clubs">
        <h2 className="text-lg font-extrabold mb-3">Các câu lạc bộ trực thuộc</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          {clubs.length ? clubs.map((c, i) => (
            <div key={i} className="card flex flex-col gap-3">
              {c.image_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={c.image_url} alt={c.name || ''} className="w-full aspect-[16/9] object-cover rounded-xl" />
              )}
              <div>
                <h3 className="font-bold">{c.name}</h3>
                {c.address && <p className="text-sm text-ink/70 mt-1">📍 {c.address}</p>}
                {c.schedule && <p className="text-sm text-ink/70">🕒 {c.schedule}</p>}
                {c.note && <p className="text-sm text-ink/60 mt-1">{c.note}</p>}
              </div>
            </div>
          )) : <p className="text-ink/50">(chưa có thông tin CLB)</p>}
        </div>
      </section>
    ),
    coaches: (
      <section key="coaches">
        <h2 className="text-lg font-extrabold mb-3">Đội ngũ huấn luyện viên</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {coaches.length ? coaches.map((c, i) => (
            <div key={i} className="card flex gap-3">
              <div className="w-16 h-16 rounded-xl bg-black/5 flex-none flex items-center justify-center overflow-hidden">
                {c.photo_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={c.photo_url} alt={c.name} className="w-full h-full object-cover" />
                ) : '🥋'}
              </div>
              <div>
                <h3 className="font-bold">{c.name}</h3>
                {c.belt && <p className="text-xs text-gold font-bold">{c.belt}</p>}
                {c.bio && <p className="text-sm text-ink/70 mt-1">{c.bio}</p>}
                <SocialIcons c={c} />
              </div>
            </div>
          )) : <p className="text-ink/50">(chưa có thông tin HLV)</p>}
        </div>
      </section>
    ),
    registration: (
      <section key="registration" id="dang-ky" className="card flex flex-col gap-4">
        <div>
          <h2 className="text-lg font-extrabold mb-3">Cách đăng ký tham gia tập luyện</h2>
          {reg.steps?.length ? (
            <ol className="list-decimal pl-5 flex flex-col gap-2.5 text-ink/80">
              {reg.steps.map((s, i) => (
                <li key={i}>
                  <span>{s}</span>
                  {i === 0 && reg.contact_link && (
                    <a href={reg.contact_link} target="_blank" rel="noopener noreferrer"
                       className="btn btn-sm btn-primary ml-2 align-middle">Liên hệ ngay</a>
                  )}
                  {i === 1 && reg.map_address && (
                    <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(reg.map_address)}`}
                       target="_blank" rel="noopener noreferrer"
                       className="btn btn-sm btn-primary ml-2 align-middle">📍 Xem bản đồ chỉ đường</a>
                  )}
                  {i === 2 && (
                    <a href="#form-dang-ky" className="btn btn-sm btn-primary ml-2 align-middle">Điền thông tin đăng ký</a>
                  )}
                </li>
              ))}
            </ol>
          ) : <p className="text-ink/50">(chưa có hướng dẫn đăng ký)</p>}
        </div>

        <RegistrationForm />
      </section>
    ),
  };

  return (
    <div className="flex flex-col gap-8">
      {staff && (
        <div className="card bg-infoBg text-info text-sm font-semibold flex items-center justify-between">
          Bạn đang xem với quyền chỉnh sửa.
          <Link href="/quan-tri/noi-dung" className="btn btn-sm btn-primary">Sửa nội dung trang này</Link>
        </div>
      )}

      {aboutOrder.filter((id) => !aboutHidden.has(id)).map((id) => blocks[id])}
    </div>
  );
}
