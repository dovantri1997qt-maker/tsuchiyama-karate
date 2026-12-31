'use client';

import { useMemo, useState } from 'react';
import type { NewsfeedPost } from '@/lib/types';
import { normalizeSearch } from '@/lib/format';
import NewsfeedCard from './NewsfeedCard';
import Pager from '@/components/Pager';

const PAGE_SIZE = 6;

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

  // posts đã được sắp xếp mới nhất trước từ server.
  const filtered = useMemo(() => {
    const needle = normalizeSearch(q).trim();
    if (!needle) return posts;
    return posts.filter((p) =>
      normalizeSearch([p.title, p.content, p.author_name].filter(Boolean).join(' ')).includes(needle)
    );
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
            {q.trim() ? 'Không tìm thấy bài viết phù hợp.' : 'Chưa có bài viết nào trên Newsfeed.'}
          </div>
        )}
      </div>
      <Pager page={pageSafe} totalPages={totalPages} setPage={setPage} />
    </>
  );
}
