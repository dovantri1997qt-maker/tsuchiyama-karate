import { createClient } from '@/lib/supabase/server';
import { isStaff, getSessionProfile } from '@/lib/auth';
import type { Post } from '@/lib/types';
import NewPostForm from '../NewPostForm';
import ActivityCard from './ActivityCard';

export const dynamic = 'force-dynamic';

export default async function HoatDongPage() {
  const supabase = createClient();
  const [{ data: posts }, { data: comments }] = await Promise.all([
    supabase.from('posts').select('*').order('created_at', { ascending: false }),
    supabase.from('comments').select('post_id'),
  ]);

  const session = await getSessionProfile();
  const staff = isStaff(session?.profile.role);

  const countByPost = new Map<string, number>();
  ((comments as { post_id: string }[]) || []).forEach((c) => {
    countByPost.set(c.post_id, (countByPost.get(c.post_id) || 0) + 1);
  });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold">Hoạt động của CLB</h1>
        <p className="text-ink/60 text-sm mt-1">Hình ảnh, bài viết về các hoạt động, giải đấu, buổi tập của CLB. Bấm vào một bài để xem đầy đủ và bình luận.</p>
      </div>

      {staff && <NewPostForm />}

      <div className="flex flex-col gap-4">
        {(posts as Post[] | null)?.length ? (
          (posts as Post[]).map((p) => (
            <ActivityCard key={p.id} post={p} commentCount={countByPost.get(p.id) || 0} />
          ))
        ) : (
          <div className="card text-center text-ink/50">Chưa có hoạt động nào được đăng.</div>
        )}
      </div>
    </div>
  );
}
