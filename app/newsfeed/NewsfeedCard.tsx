import Link from 'next/link';
import type { NewsfeedPost } from '@/lib/types';
import { fmtDateVN } from '@/lib/format';
import LikeButton from './LikeButton';
import CopyLinkButton from './CopyLinkButton';

export default function NewsfeedCard({
  post, commentCount, initialLikeCount, initiallyLiked, canInteract,
}: {
  post: NewsfeedPost;
  commentCount: number;
  initialLikeCount: number;
  initiallyLiked: boolean;
  canInteract: boolean;
}) {
  const excerpt = post.content ? (post.content.length > 160 ? post.content.slice(0, 160) + '…' : post.content) : null;

  return (
    <Link href={`/newsfeed/${post.id}`} className="card flex gap-4 hover:-translate-y-0.5 transition">
      {post.image_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={post.image_url} alt={post.title} className="w-28 h-28 sm:w-36 sm:h-36 object-cover rounded-xl flex-none" />
      ) : (
        <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-xl bg-black/5 flex items-center justify-center text-3xl flex-none">📰</div>
      )}
      <div className="flex-1 min-w-0 flex flex-col gap-1">
        <h2 className="font-extrabold">{post.title}</h2>
        {excerpt && <p className="text-sm text-ink/70 line-clamp-2">{excerpt}</p>}
        <div className="text-xs text-ink/40">
          <span className="font-semibold text-ink/60">{post.author_name}</span>
          <span> · {fmtDateVN(post.created_at.slice(0, 10))}</span>
        </div>
        <div className="flex items-center gap-2 mt-auto flex-wrap">
          <LikeButton postId={post.id} initialCount={initialLikeCount} initiallyLiked={initiallyLiked} canInteract={canInteract} />
          <span className="text-xs text-ink/40">💬 {commentCount} bình luận</span>
          <CopyLinkButton path={`/newsfeed/${post.id}`} />
        </div>
      </div>
    </Link>
  );
}
