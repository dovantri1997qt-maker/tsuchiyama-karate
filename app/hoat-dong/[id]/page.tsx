import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { isStaff, isAdmin, getSessionProfile } from '@/lib/auth';
import type { Post, Comment } from '@/lib/types';
import type { Metadata } from 'next';
import ActivityPost from '../ActivityPost';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const supabase = createClient();
  const { data: post } = await supabase.from('posts').select('title,body').eq('id', params.id).maybeSingle();
  if (!post) return {};
  const description = (post.body || '').slice(0, 160) || 'Hoạt động của câu lạc bộ Tsuchiyama Karate.';
  return {
    title: post.title,
    description,
    openGraph: { title: post.title || undefined, description },
  };
}

export default async function ActivityDetailPage({ params }: { params: { id: string } }) {
  const supabase = createClient();
  const [{ data: post }, { data: comments }] = await Promise.all([
    supabase.from('posts').select('*').eq('id', params.id).maybeSingle(),
    supabase.from('comments').select('*').eq('post_id', params.id).order('created_at', { ascending: true }),
  ]);
  if (!post) notFound();

  const session = await getSessionProfile();
  // Xoá bài: chỉ admin. Xoá bình luận: admin hoặc HLV (không đổi).
  const canDeletePost = isAdmin(session?.profile.role);
  const canModerateComments = isStaff(session?.profile.role);

  return (
    <div className="flex flex-col gap-4">
      <Link href="/hoat-dong" className="text-sm font-semibold text-navy hover:underline w-fit">← Tất cả hoạt động</Link>
      <ActivityPost
        post={post as Post}
        comments={(comments as Comment[]) || []}
        canDeletePost={canDeletePost}
        canModerateComments={canModerateComments}
      />
    </div>
  );
}
