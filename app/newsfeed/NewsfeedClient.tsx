'use client';

import { useMemo, useState } from 'react';
import type { NewsfeedPost, PostBlock } from '@/lib/types';
import { normalizeSearch } from '@/lib/format';
import NewsfeedCard from './NewsfeedCard';
import Pager from '@/components/Pager';

const PAGE_SIZE = 5;

function searchTextOf(post: NewsfeedPost): string {
  const blockText = (post.blocks || [])
    .filter((b): b is PostBlock & { type: 'text' } => b.type === 'text')
    .map((b) => b.text)
    .join(' ');
  return normalizeSearch([post.title, post.body, post.author_name, blockText].filter(Boolean).join(' '));
}

export default function NewsfeedClient({
  posts, commentCounts, likeCounts, likedByMe, canInteract,
}: {
  posts: NewsfeedPost[];
  commentCounts: Record<string, number>;
  likeCounts: Record<string, number>;
  likedByMe: Record<string, boolean>;
  canInteract: boolean;
}) {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(0);

  // posts đã được sắp xếp mới nhất trước từ server, nên trang 1 luôn là 5 bài gần nhất.
  const filtered = useMemo(() => {
    const needle = normalizeSearch(q).trim();
    if (!needle) return posts;
    return posts.filter((p) => searchTextOf(p).includes(needle));
  }, [posts, q]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageSafe = Math.min(page, totalPages - 1);
  const pageItems = filtered.slice(pageSafe * PAGE_SIZE, pageSafe * PAGE_SIZE + PAGE_SIZE);

  return (
    <>
      <input
        value={q}
        onChange={(e) => { setQ(e.target.value); setPage(0); }}
        placeholder="🔎 Tìm theo tiêu đề, nội dung hoặc người đăng…"
        className="w-full rounded-xl border border-black/15 px-3 py-2 text-sm"
      />

      <div className="flex flex-col gap-4">
        {pageItems.length ? (
          pageItems.map((p) => (
            <NewsfeedCard
              key={p.id}
              post={p}
              commentCount={commentCounts[p.id] || 0}
              initialLikeCount={likeCounts[p.id] || 0}
              initiallyLiked={!!likedByMe[p.id]}
              canInteract={canInteract}
            />
          ))
        ) : (
          <div className="card text-center text-ink/50">
            {q.trim() ? 'Không tìm thấy bài viết phù hợp.' : 'Chưa có bài viết nào trên Bảng tin.'}
          </div>
        )}
      </div>
      <Pager page={pageSafe} totalPages={totalPages} setPage={setPage} />
    </>
  );
}
