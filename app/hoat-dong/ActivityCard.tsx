import Link from 'next/link';
import type { Post } from '@/lib/types';
import { fmtDateVN } from '@/lib/format';
import CopyLinkButton from '@/components/CopyLinkButton';

export default function ActivityCard({ post, commentCount }: { post: Post; commentCount: number }) {
  const excerpt = post.body ? (post.body.length > 160 ? post.body.slice(0, 160) + '…' : post.body) : null;

  return (
    <Link href={`/hoat-dong/${post.id}`} className="card flex gap-4 hover:-translate-y-0.5 transition">
      {post.image_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={post.image_url} alt={post.title || ''} className="w-28 h-28 sm:w-36 sm:h-36 object-cover rounded-xl flex-none" />
      ) : (
        <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-xl bg-black/5 flex items-center justify-center text-3xl flex-none">🥋</div>
      )}
      <div className="flex-1 min-w-0 flex flex-col gap-1">
        {post.title && <h2 className="font-extrabold">{post.title}</h2>}
        {excerpt && <p className="text-sm text-ink/70 line-clamp-2">{excerpt}</p>}
        <div className="flex items-center gap-3 text-xs text-ink/40 mt-auto flex-wrap">
          <span>{fmtDateVN(post.created_at.slice(0, 10))}</span>
          <span>💬 {commentCount} bình luận</span>
          <CopyLinkButton path={`/hoat-dong/${post.id}`} />
        </div>
      </div>
    </Link>
  );
}
