'use client';

import { useEffect, useState, useTransition } from 'react';
import { createClient } from '@/lib/supabase/client';

/** Nút thả tim — đếm theo thời gian thực (mọi người đang xem bài đều thấy số cập nhật ngay). */
export default function LikeButton({
  postId, initialCount, initiallyLiked, canInteract, size = 'sm',
}: { postId: string; initialCount: number; initiallyLiked: boolean; canInteract: boolean; size?: 'sm' | 'md' }) {
  const [count, setCount] = useState(initialCount);
  const [liked, setLiked] = useState(initiallyLiked);
  const [pending, start] = useTransition();

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`newsfeed-likes-${postId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'newsfeed_likes', filter: `post_id=eq.${postId}` }, () => {
        setCount((c) => c + 1);
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'newsfeed_likes', filter: `post_id=eq.${postId}` }, () => {
        setCount((c) => Math.max(0, c - 1));
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [postId]);

  const toggle = () => {
    if (!canInteract || pending) return;
    start(async () => {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      if (liked) {
        setLiked(false);
        const { error } = await supabase.from('newsfeed_likes').delete().eq('post_id', postId).eq('user_id', user.id);
        if (error) setLiked(true); // lỗi thì trả lại trạng thái cũ
      } else {
        setLiked(true);
        const { error } = await supabase.from('newsfeed_likes').insert({ post_id: postId, user_id: user.id });
        if (error) setLiked(false);
      }
    });
  };

  return (
    <button
      type="button"
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggle(); }}
      disabled={!canInteract || pending}
      title={canInteract ? undefined : 'Đăng nhập để thả tim'}
      className={`inline-flex items-center gap-1 rounded-full font-semibold transition
        ${size === 'sm' ? 'text-xs px-2.5 py-1' : 'text-sm px-3 py-1.5'}
        ${liked ? 'bg-danger/10 text-danger' : 'bg-black/5 text-ink/60 hover:bg-black/10'}
        ${!canInteract ? 'cursor-default opacity-70' : ''}`}
    >
      {liked ? '❤️' : '🤍'} {count}
    </button>
  );
}
