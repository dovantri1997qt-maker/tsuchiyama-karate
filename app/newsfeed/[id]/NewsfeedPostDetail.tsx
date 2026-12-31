'use client';

import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import type { NewsfeedPost, NewsfeedComment } from '@/lib/types';
import { fmtDateVN } from '@/lib/format';
import { deleteNewsfeedPost } from '../actions';
import LikeButton from '../LikeButton';
import CopyLinkButton from '@/components/CopyLinkButton';

/** Trang chi tiết 1 bài Bảng tin: tiêu đề trên cùng, ảnh phóng to nằm giữa, nội dung tiếp theo,
 * rồi đến hàng lượt thích + chia sẻ, và bình luận hiển thị theo thời gian thực ở dưới cùng. */
export default function NewsfeedPostDetail({
  post, initialComments, initialLikeCount, initiallyLiked, session,
}: {
  post: NewsfeedPost;
  initialComments: NewsfeedComment[];
  initialLikeCount: number;
  initiallyLiked: boolean;
  session: { userId: string; isStaff: boolean } | null;
}) {
  const router = useRouter();
  const [comments, setComments] = useState(initialComments);
  const [content, setContent] = useState('');
  const [pending, start] = useTransition();
  const [error, setError] = useState('');

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`newsfeed-comments-${post.id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'newsfeed_comments', filter: `post_id=eq.${post.id}` },
        (payload) => {
          const row = payload.new as NewsfeedComment;
          setComments((cur) => (cur.some((c) => c.id === row.id) ? cur : [...cur, row]));
        }
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'newsfeed_comments', filter: `post_id=eq.${post.id}` },
        (payload) => {
          const row = payload.old as { id: string };
          setComments((cur) => cur.filter((c) => c.id !== row.id));
        }
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [post.id]);

  const canDeletePost = !!session && (session.userId === post.author_id || session.isStaff);

  const submitComment = () =>
    start(async () => {
      if (!session) return;
      setError('');
      const text = content.trim();
      if (!text) return;
      const supabase = createClient();
      const { error } = await supabase.from('newsfeed_comments').insert({ post_id: post.id, content: text });
      if (error) { setError(error.message); return; }
      setContent('');
    });

  const removeComment = (id: string) =>
    start(async () => {
      if (!confirm('Xoá bình luận này?')) return;
      const supabase = createClient();
      const { error } = await supabase.from('newsfeed_comments').delete().eq('id', id);
      if (error) alert(error.message);
    });

  const removePost = () =>
    start(async () => {
      if (!confirm('Xoá bài đăng này? Bình luận và lượt thích cũng sẽ bị xoá theo.')) return;
      try {
        await deleteNewsfeedPost(post.id);
        router.push('/newsfeed');
        router.refresh();
      } catch (e: any) {
        alert(e.message || 'Có lỗi xảy ra.');
      }
    });

  return (
    <article className="flex flex-col gap-5">
      <div className="card flex flex-col gap-4">
        {/* Tiêu đề trên cùng */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <h1 className="text-xl font-extrabold">{post.title}</h1>
            <div className="text-xs text-ink/40 mt-1">
              <span className="font-semibold text-ink/60">{post.author_name}</span> · {fmtDateVN(post.created_at.slice(0, 10))}
            </div>
          </div>
          {canDeletePost && (
            <button className="btn btn-sm btn-danger flex-none" disabled={pending} onClick={removePost}>
              Xoá bài
            </button>
          )}
        </div>

        {/* Nội dung: ảnh phóng to nằm giữa, các đoạn văn theo đúng thứ tự đã sắp xếp khi đăng */}
        {post.blocks?.length ? (
          <div className="flex flex-col gap-4">
            {post.blocks.map((b, i) =>
              b.type === 'image' ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={i}
                  src={b.url}
                  alt=""
                  className="w-full sm:max-w-xl mx-auto max-h-[70vh] object-contain rounded-xl bg-black/5"
                />
              ) : (
                <p key={i} className="text-sm text-ink/80 whitespace-pre-wrap leading-relaxed">{b.text}</p>
              )
            )}
          </div>
        ) : (
          <>
            {post.image_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={post.image_url}
                alt={post.title}
                className="w-full sm:max-w-xl mx-auto max-h-[70vh] object-contain rounded-xl bg-black/5"
              />
            )}
            {post.body && <p className="text-sm text-ink/80 whitespace-pre-wrap leading-relaxed">{post.body}</p>}
          </>
        )}

        {/* Lượt thích, bình luận (số lượng) và nút chia sẻ — nằm bên dưới cùng */}
        <div className="flex items-center gap-2 flex-wrap pt-1 border-t border-black/5">
          <LikeButton postId={post.id} initialCount={initialLikeCount} initiallyLiked={initiallyLiked} canInteract={!!session} size="md" />
          <span className="text-xs text-ink/40">💬 {comments.length} bình luận</span>
          <CopyLinkButton path={`/newsfeed/${post.id}`} size="md" />
        </div>
      </div>

      <div className="card flex flex-col gap-3">
        <h2 className="font-bold text-sm">💬 Bình luận (theo thời gian thực)</h2>

        <div className="flex flex-col gap-3">
          {comments.map((c) => (
            <div key={c.id} className="flex items-start justify-between gap-2 text-sm bg-black/[0.03] rounded-lg px-3 py-2">
              <div>
                <span className="font-bold">{c.author_name}</span>
                <span className="text-ink/40 text-xs ml-2">{fmtDateVN(c.created_at.slice(0, 10))}</span>
                <p className="text-ink/80 mt-0.5 whitespace-pre-wrap">{c.content}</p>
              </div>
              {session && (session.userId === c.author_id || session.isStaff) && (
                <button className="text-xs text-danger font-semibold flex-none" disabled={pending} onClick={() => removeComment(c.id)}>
                  Xoá
                </button>
              )}
            </div>
          ))}
          {!comments.length && <p className="text-sm text-ink/40">Chưa có bình luận nào. Hãy là người đầu tiên!</p>}
        </div>

        {session ? (
          <form className="grid gap-2 field text-sm" onSubmit={(e) => { e.preventDefault(); submitComment(); }}>
            <textarea value={content} onChange={(e) => setContent(e.target.value)} required rows={2} placeholder="Viết bình luận…" />
            {error && <p className="text-danger text-xs">{error}</p>}
            <button className="btn btn-primary btn-sm w-fit" disabled={pending} type="submit">
              {pending ? 'Đang gửi…' : 'Gửi bình luận'}
            </button>
          </form>
        ) : (
          <p className="text-sm text-ink/50">Đăng nhập để bình luận.</p>
        )}
      </div>
    </article>
  );
}
