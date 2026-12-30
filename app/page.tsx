import { createClient } from '@/lib/supabase/server';
import type { Post } from '@/lib/types';
import { fmtDateVN } from '@/lib/format';
import NewPostForm from './NewPostForm';
import { isStaff, getSessionProfile } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const supabase = createClient();
  const { data: posts } = await supabase
    .from('posts')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(30);
  const session = await getSessionProfile();
  const staff = isStaff(session?.profile.role);

  return (
    <div className="flex flex-col gap-6">
      <section className="card bg-navy text-white border-none">
        <h1 className="text-2xl sm:text-3xl font-extrabold">Tsuchiyama Karate</h1>
        <p className="mt-2 text-white/80 max-w-2xl">
          Trang hoạt động của võ đường — ảnh và tin tức các buổi tập, sự kiện, giải đấu của câu lạc bộ.
        </p>
        <div className="flex gap-2 mt-4">
          <a href="/gioi-thieu" className="btn bg-gold text-[#1a1200] border-none font-bold">Giới thiệu võ đường</a>
          <a href="/gioi-thieu#dang-ky" className="btn bg-white/10 text-white border-white/30">Cách đăng ký tập</a>
        </div>
      </section>

      {staff && <NewPostForm />}

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {(posts as Post[] | null)?.length ? (
          (posts as Post[]).map((p) => (
            <article key={p.id} className="card flex flex-col gap-2">
              {p.image_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.image_url} alt={p.title || ''} className="w-full aspect-[4/3] object-cover rounded-xl" />
              )}
              <h3 className="font-bold text-sm">{p.title}</h3>
              {p.body && <p className="text-sm text-ink/70 whitespace-pre-wrap">{p.body}</p>}
              <div className="text-xs text-ink/40">{fmtDateVN(p.created_at.slice(0, 10))}</div>
            </article>
          ))
        ) : (
          <div className="card col-span-full text-center text-ink/50">Chưa có hoạt động nào được đăng.</div>
        )}
      </div>
    </div>
  );
}
