import { createClient } from '@/lib/supabase/server';
import { isStaff, getSessionProfile } from '@/lib/auth';
import type { Post, Comment } from '@/lib/types';
import NewPostForm from '../NewPostForm';
import ActivityPost from './ActivityPost';

export const dynamic = 'force-dynamic';

export default async function HoatDongPage() {
  const supabase = createClient();
  const [{ data: posts }, { data: comments }] = await Promise.all([
    supabase.from('posts').select('*').order('created_at', { ascending: false }),
    supabase.from('comments').select('*').order('created_at', { ascending: true }),
  ]);

  const session = await getSessionProfile();
  const staff = isStaff(session?.profile.role);

  const commentsByPost = new Map<string, Comment[]>();
  ((comments as Comment[]) || []).forEach((c) => {
    const arr = commentsByPost.get(c.post_id) || [];
    arr.push(c);
    commentsByPost.set(c.post_id, arr);
  });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold">Hoạt động của CLB</h1>
        <p className="text-ink/60 text-sm mt-1">Hình ảnh, bài viết về các hoạt động, giải đấu, buổi tập của CLB. Mọi người đều có thể xem và bình luận.</p>
      </div>

      {staff && <NewPostForm />}

      <div className="flex flex-col gap-5">
        {(posts as Post[] | null)?.length ? (
          (posts as Post[]).map((p) => (
            <ActivityPost key={p.id} post={p} comments={commentsByPost.get(p.id) || []} canModerate={staff} />
          ))
        ) : (
          <div className="card text-center text-ink/50">Chưa có hoạt động nào được đăng.</div>
        )}
      </div>
    </div>
  );
}
