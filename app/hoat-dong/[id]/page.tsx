import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { isStaff, getSessionProfile } from '@/lib/auth';
import type { Post, Comment } from '@/lib/types';
import ActivityPost from '../ActivityPost';

export const dynamic = 'force-dynamic';

export default async function ActivityDetailPage({ params }: { params: { id: string } }) {
  const supabase = createClient();
  const [{ data: post }, { data: comments }] = await Promise.all([
    supabase.from('posts').select('*').eq('id', params.id).maybeSingle(),
    supabase.from('comments').select('*').eq('post_id', params.id).order('created_at', { ascending: true }),
  ]);
  if (!post) notFound();

  const session = await getSessionProfile();
  const staff = isStaff(session?.profile.role);

  return (
    <div className="flex flex-col gap-4">
      <Link href="/hoat-dong" className="text-sm font-semibold text-navy hover:underline w-fit">← Tất cả hoạt động</Link>
      <ActivityPost post={post as Post} comments={(comments as Comment[]) || []} canModerate={staff} />
    </div>
  );
}
