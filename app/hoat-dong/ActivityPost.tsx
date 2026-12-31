'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import type { Post, Comment } from '@/lib/types';
import { fmtDateVN } from '@/lib/format';
import { addComment, deleteComment } from './actions';
import { deletePost } from '../actions-posts';
import CopyLinkButton from '@/components/CopyLinkButton';

/** Trang chi tiết 1 bài hoạt động: toàn bộ nội dung (nhiều đoạn văn/ảnh) + bình luận. */
export default function ActivityPost({
  post, comments, canDeletePost, canModerateComments,
}: { post: Post; comments: Comment[]; canDeletePost: boolean; canModerateComments: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState('');

  return (
    <article className="flex flex-col gap-5">
      <div className="card flex flex-col gap-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            {post.title && <h1 className="text-xl font-extrabold">{post.title}</h1>}
            <div className="text-xs text-ink/40 mt-1">{fmtDateVN(post.created_at.slice(0, 10))}</div>
          </div>
          {canDeletePost && (
            <button
              className="btn btn-sm btn-danger flex-none"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  if (confirm('Xoá bài đăng này? Các bình luận cũng sẽ bị xoá theo.')) {
                    try { await deletePost(post.id); router.push('/hoat-dong'); router.refresh(); }
                    catch (e: any) { alert(e.message || 'Có lỗi xảy ra.'); }
                  }
                })
              }
            >
              Xoá bài
            </button>
          )}
        </div>

        {post.blocks?.length ? (
          <div className="flex flex-col gap-4">
            {post.blocks.map((b, i) =>
              b.type === 'image' ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={i} src={b.url} alt="" className="w-full max-h-[600px] object-cover rounded-xl" />
              ) : (
                <p key={i} className="text-sm text-ink/80 whitespace-pre-wrap leading-relaxed">{b.text}</p>
              )
            )}
          </div>
        ) : (
          <>
            {post.image_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={post.image_url} alt={post.title || ''} className="w-full max-h-[600px] object-cover rounded-xl" />
            )}
            {post.body && <p className="text-sm text-ink/80 whitespace-pre-wrap leading-relaxed">{post.body}</p>}
          </>
        )}

        <div className="pt-1 border-t border-black/5">
          <CopyLinkButton path={`/hoat-dong/${post.id}`} size="md" />
        </div>
      </div>

      <div className="card flex flex-col gap-3">
        <h2 className="font-bold text-sm">💬 {comments.length} bình luận</h2>

        <div className="flex flex-col gap-3">
          {comments.map((c) => (
            <div key={c.id} className="flex items-start justify-between gap-2 text-sm bg-black/[0.03] rounded-lg px-3 py-2">
              <div>
                <span className="font-bold">{c.name || 'Ẩn danh'}</span>
                <span className="text-ink/40 text-xs ml-2">{fmtDateVN(c.created_at.slice(0, 10))}</span>
                <p className="text-ink/80 mt-0.5 whitespace-pre-wrap">{c.content}</p>
              </div>
              {canModerateComments && (
                <button
                  className="text-xs text-danger font-semibold flex-none"
                  disabled={pending}
                  onClick={() =>
                    start(async () => {
                      if (confirm('Xoá bình luận này?')) {
                        try { await deleteComment(c.id); } catch (e: any) { alert(e.message || 'Có lỗi xảy ra.'); }
                      }
                    })
                  }
                >
                  Xoá
                </button>
              )}
            </div>
          ))}
          {!comments.length && <p className="text-sm text-ink/40">Chưa có bình luận nào. Hãy là người đầu tiên!</p>}
        </div>

        <form
          id={`cf-${post.id}`}
          className="grid sm:grid-cols-2 gap-2 field text-sm"
          action={(fd) =>
            start(async () => {
              setError('');
              try {
                await addComment(post.id, fd);
                (document.getElementById(`cf-${post.id}`) as HTMLFormElement)?.reset();
              } catch (e: any) {
                setError(e.message || 'Có lỗi xảy ra.');
              }
            })
          }
        >
          <input name="name" placeholder="Tên của bạn (không bắt buộc)" />
          <input name="email" type="email" required placeholder="Email (bắt buộc để bình luận)" />
          <textarea name="content" required rows={2} placeholder="Viết bình luận…" className="sm:col-span-2" />
          {error && <p className="text-danger text-xs sm:col-span-2">{error}</p>}
          <button className="btn btn-primary btn-sm w-fit sm:col-span-2" disabled={pending} type="submit">
            {pending ? 'Đang gửi…' : 'Gửi bình luận'}
          </button>
        </form>
      </div>
    </article>
  );
}
