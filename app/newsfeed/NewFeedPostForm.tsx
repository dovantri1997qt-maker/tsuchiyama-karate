'use client';

import { useRef, useState, useTransition } from 'react';
import { createNewsfeedPost } from './actions';
import { compressImage } from '@/lib/imageCompress';

/** Form đăng bài mới — dành cho MỌI tài khoản đã đăng nhập (không riêng admin/HLV). */
export default function NewFeedPostForm() {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [pending, start] = useTransition();
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleFile(f: File) {
    setError('');
    try {
      const compressed = await compressImage(f);
      setImageFile(compressed);
      setPreview(URL.createObjectURL(compressed));
    } catch (e: any) {
      setError(e.message || 'Không thể xử lý ảnh.');
    }
  }

  function clearImage() {
    setImageFile(null);
    setPreview('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  const reset = () => {
    setTitle('');
    setContent('');
    clearImage();
  };

  const submit = () =>
    start(async () => {
      setError('');
      try {
        const fd = new FormData();
        fd.set('title', title);
        fd.set('content', content);
        if (imageFile) fd.set('image', imageFile);
        await createNewsfeedPost(fd);
        reset();
      } catch (e: any) {
        setError(e.message || 'Có lỗi xảy ra.');
      }
    });

  return (
    <div className="card flex flex-col gap-3">
      <h2 className="font-bold text-sm">Đăng bài mới lên Newsfeed</h2>
      <label className="field text-sm">
        Tiêu đề
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Tiêu đề bài viết…" />
      </label>
      <label className="field text-sm">
        Nội dung (không bắt buộc)
        <textarea value={content} onChange={(e) => setContent(e.target.value)} rows={3} placeholder="Chia sẻ điều gì đó…" />
      </label>

      {preview && (
        <div className="relative w-fit">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="" className="max-h-56 rounded-lg object-cover" />
          <button
            type="button"
            className="absolute -top-2 -right-2 bg-white border border-black/15 rounded-full w-6 h-6 text-xs leading-none"
            onClick={clearImage}
            title="Bỏ ảnh"
          >
            ✕
          </button>
        </div>
      )}

      <div className="flex gap-2 flex-wrap items-center">
        <label className="btn btn-sm cursor-pointer">
          + Ảnh
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
          />
        </label>
        <span className="text-xs text-ink/40">Ảnh sẽ được tự động nén trước khi đăng.</span>
      </div>

      {error && <p className="text-xs text-danger font-semibold">{error}</p>}
      <button className="btn btn-primary self-start" disabled={pending || !title.trim()} onClick={submit} type="button">
        {pending ? 'Đang đăng…' : 'Đăng bài'}
      </button>
    </div>
  );
}
