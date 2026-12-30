'use client';

import { useRef, useState, useTransition } from 'react';
import { createPost } from './actions-posts';

export default function NewPostForm() {
  const ref = useRef<HTMLFormElement>(null);
  const [pending, start] = useTransition();
  const [error, setError] = useState('');

  return (
    <form
      ref={ref}
      action={(fd) =>
        start(async () => {
          setError('');
          try {
            await createPost(fd);
            ref.current?.reset();
          } catch (e: any) {
            setError(e.message || 'Có lỗi xảy ra.');
          }
        })
      }
      className="card flex flex-col gap-3"
    >
      <h2 className="font-bold text-sm">Đăng hoạt động mới</h2>
      <div className="grid sm:grid-cols-2 gap-3 field">
        <label>
          Tiêu đề
          <input name="title" placeholder="VD: Buổi tập cuối tuần" />
        </label>
        <label>
          Ảnh
          <input name="image" type="file" accept="image/*" />
        </label>
      </div>
      <label className="field">
        Nội dung
        <textarea name="body" rows={2} placeholder="Mô tả ngắn về hoạt động…" />
      </label>
      {error && <p className="text-xs text-danger font-semibold">{error}</p>}
      <button className="btn btn-primary self-start" disabled={pending} type="submit">
        {pending ? 'Đang đăng…' : 'Đăng bài'}
      </button>
    </form>
  );
}
