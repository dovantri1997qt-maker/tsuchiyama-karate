import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getSessionProfile, isStaff } from '@/lib/auth';
import type { NewsfeedPost, NewsfeedComment } from '@/lib/types';
import type { Metadata } from 'next';
import NewsfeedPostDetail from './NewsfeedPostDetail';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const supabase = createClient();
  const { data: post } = await supabase.from('newsfeed_posts').select('title,content').eq('id', params.id).maybeSingle();
  if (!post) return {};
  const description = (post.content || '').slice(0, 160) || 'Newsfeed của câu lạc bộ Tsuchiyama Karate.';
  return {
    title: post.title,
    description,
    openGraph: { title: post.title || undefined, description },
  };
}

export default async function NewsfeedDetailPage({ params }: { params: { id: string } }) {
  const supabase = createClient();
  const [{ data: post }, { data: comments }, { data: likes }] = await Promise.all([
    supabase.from('newsfeed_posts').select('*').eq('id', params.id).maybeSingle(),
    supabase.from('newsfeed_comments').select('*').eq('post_id', params.id).order('created_at', { ascending: true }),
    supabase.from('newsfeed_likes').select('user_id').eq('post_id', params.id),
  ]);
  if (!post) notFound();

  const session = await getSessionProfile();
  const likeRows = (likes as { user_id: string }[] | null) || [];
  const initiallyLiked = !!session && likeRows.some((l) => l.user_id === session.userId);

  return (
    <div className="flex flex-col gap-4">
      <Link href="/newsfeed" className="text-sm font-semibold text-navy hover:underline w-fit">← Tất cả bài viết</Link>
      <NewsfeedPostDetail
        post={post as NewsfeedPost}
        initialComments={(comments as NewsfeedComment[] | null) || []}
        initialLikeCount={likeRows.length}
        initiallyLiked={initiallyLiked}
        session={session ? { userId: session.userId, isStaff: isStaff(session.profile.role) } : null}
      />
    </div>
  );
}
