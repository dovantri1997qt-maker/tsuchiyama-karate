import { createClient } from '@/lib/supabase/server';
import { isAdmin, getSessionProfile } from '@/lib/auth';
import type { Post } from '@/lib/types';
import NewPostForm from '../NewPostForm';
import HoatDongClient from './HoatDongClient';
import type { Metadata } from 'next';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Hoạt động',
  description: 'Các hoạt động, buổi tập và sự kiện gần đây của câu lạc bộ Tsuchiyama Karate.',
};

export default async function HoatDongPage() {
  const supabase = createClient();
  const [{ data: posts }, { data: comments }] = await Promise.all([
    supabase.from('posts').select('*').order('created_at', { ascending: false }),
    supabase.from('comments').select('post_id'),
  ]);

  const session = await getSessionProfile();
  // Chỉ admin đăng bài Hoạt động (HLV không còn quyền này).
  const canPost = isAdmin(session?.profile.role);

  const commentCounts: Record<string, number> = {};
  ((comments as { post_id: string }[]) || []).forEach((c) => {
    commentCounts[c.post_id] = (commentCounts[c.post_id] || 0) + 1;
  });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold">Hoạt động của CLB</h1>
        <p className="text-ink/60 text-sm mt-1">Hình ảnh, bài viết về các hoạt động, giải đấu, buổi tập của CLB. Bấm vào một bài để xem đầy đủ và bình luận.</p>
      </div>

      {canPost && <NewPostForm />}

      <HoatDongClient posts={(posts as Post[] | null) || []} commentCounts={commentCounts} />
    </div>
  );
}
