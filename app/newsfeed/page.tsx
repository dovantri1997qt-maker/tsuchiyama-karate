import { createClient } from '@/lib/supabase/server';
import { getSessionProfile } from '@/lib/auth';
import type { NewsfeedPost } from '@/lib/types';
import NewFeedPostForm from './NewFeedPostForm';
import NewsfeedClient from './NewsfeedClient';
import type { Metadata } from 'next';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Newsfeed',
  description: 'Newsfeed — nơi mọi thành viên chia sẻ hình ảnh, khoảnh khắc của câu lạc bộ Tsuchiyama Karate.',
};

export default async function NewsfeedPage() {
  const supabase = createClient();
  const [{ data: posts }, { data: comments }, { data: likes }] = await Promise.all([
    supabase.from('newsfeed_posts').select('*').order('created_at', { ascending: false }),
    supabase.from('newsfeed_comments').select('post_id'),
    supabase.from('newsfeed_likes').select('post_id, user_id'),
  ]);

  const session = await getSessionProfile();

  const commentCounts: Record<string, number> = {};
  ((comments as { post_id: string }[]) || []).forEach((c) => {
    commentCounts[c.post_id] = (commentCounts[c.post_id] || 0) + 1;
  });

  const likeCounts: Record<string, number> = {};
  const likedByMe: Record<string, boolean> = {};
  ((likes as { post_id: string; user_id: string }[]) || []).forEach((l) => {
    likeCounts[l.post_id] = (likeCounts[l.post_id] || 0) + 1;
    if (session && l.user_id === session.userId) likedByMe[l.post_id] = true;
  });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold">Newsfeed</h1>
        <p className="text-ink/60 text-sm mt-1">
          Mọi tài khoản đã đăng nhập đều có thể đăng bài, bình luận và thả tim. Khách chưa đăng nhập xem được bài
          viết và có thể copy link để chia sẻ, nhưng không đăng/bình luận/thích được.
        </p>
      </div>

      {session ? (
        <NewFeedPostForm />
      ) : (
        <div className="card text-sm text-ink/60">Đăng nhập để đăng bài, bình luận và thả tim trên Newsfeed.</div>
      )}

      <NewsfeedClient
        posts={(posts as NewsfeedPost[] | null) || []}
        commentCounts={commentCounts}
        likeCounts={likeCounts}
        likedByMe={likedByMe}
        canInteract={!!session}
      />
    </div>
  );
}
