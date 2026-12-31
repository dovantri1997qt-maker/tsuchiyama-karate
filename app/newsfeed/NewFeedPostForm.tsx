'use client';

import { useState, useTransition } from 'react';
import { createNewsfeedPost } from './actions';
import { compressImage } from '@/lib/imageCompress';

type Block =
  | { id: string; type: 'text'; text: string }
  | { id: string; type: 'image'; file: File; preview: string };

let blockIdSeq = 0;
const newBlockId = () => `nb${Date.now()}_${blockIdSeq++}`;

/** Form đăng bài mới lên Bảng tin — kéo-thả nhiều đoạn văn/ảnh giống trang Hoạt động,
 * nhưng dành cho MỌI tài khoản đã đăng nhập (không riêng admin/HLV), và ảnh luôn được nén trước khi đăng. */
export default function NewFeedPostForm() {
  const [title, setTitle] = useState('');
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [pending, start] = useTransition();
  const [compressing, setCompressing] = useState(false);
  const [error, setError] = useState('');
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);

  const addText = () => setBlocks((b) => [...b, { id: newBlockId(), type: 'text', text: '' }]);

  const addImage = async (file: File) => {
    setError('');
    setCompressing(true);
    try {
      const compressed = await compressImage(file);
      setBlocks((b) => [...b, { id: newBlockId(), type: 'image', file: compressed, preview: URL.createObjectURL(compressed) }]);
    } catch (e: any) {
      setError(e.message || 'Không thể xử lý ảnh.');
    } finally {
      setCompressing(false);
    }
  };

  const updateText = (i: number, text: string) =>
    setBlocks((b) => b.map((x, idx) => (idx === i && x.type === 'text' ? { ...x, text } : x)));
  const removeBlock = (i: number) => setBlocks((b) => b.filter((_, idx) => idx !== i));
  const move = (i: number, dir: -1 | 1) =>
    setBlocks((b) => {
      const j = i + dir;
      if (j < 0 || j >= b.length) return b;
      const copy = [...b];
      [copy[i], copy[j]] = [copy[j], copy[i]];
      return copy;
    });

  function handleDrop(targetId: string) {
    setOverId(null);
    if (!dragId || dragId === targetId) { setDragId(null); return; }
    setBlocks((b) => {
      const copy = [...b];
      const from = copy.findIndex((x) => x.id === dragId);
      const to = copy.findIndex((x) => x.id === targetId);
      if (from === -1 || to === -1) return b;
      const [moved] = copy.splice(from, 1);
      copy.splice(to, 0, moved);
      return copy;
    });
    setDragId(null);
  }

  const reset = () => { setTitle(''); setBlocks([]); };

  const submit = () =>
    start(async () => {
      setError('');
      try {
        const fd = new FormData();
        fd.set('title', title);
        fd.set('block_count', String(blocks.length));
        blocks.forEach((blk, i) => {
          fd.set(`block_${i}_type`, blk.type);
          if (blk.type === 'text') fd.set(`block_${i}_text`, blk.text);
          else fd.set(`block_${i}_image`, blk.file);
        });
        await createNewsfeedPost(fd);
        reset();
      } catch (e: any) {
        setError(e.message || 'Có lỗi xảy ra.');
      }
    });

  return (
    <div className="card flex flex-col gap-3">
      <h2 className="font-bold text-sm">Đăng bài mới lên Bảng tin</h2>
      <label className="field text-sm">
        Tiêu đề
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Tiêu đề bài viết…" />
      </label>

      {blocks.length > 0 && (
        <div className="flex flex-col gap-2">
          {blocks.map((blk, i) => (
            <div
              key={blk.id}
              draggable
              onDragStart={() => setDragId(blk.id)}
              onDragOver={(e) => { e.preventDefault(); setOverId(blk.id); }}
              onDragLeave={() => setOverId((id) => (id === blk.id ? null : id))}
              onDrop={() => handleDrop(blk.id)}
              onDragEnd={() => { setDragId(null); setOverId(null); }}
              className={`border rounded-lg p-2 flex gap-2 items-start bg-white transition
                ${overId === blk.id ? 'border-navy border-2' : 'border-black/10'}`}
            >
              <div className="flex flex-col items-center gap-1 flex-none pt-1">
                <span className="text-ink/30 cursor-grab active:cursor-grabbing select-none" title="Kéo để đổi vị trí">☰</span>
                <button type="button" className="text-xs disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)}>▲</button>
                <button type="button" className="text-xs disabled:opacity-30" disabled={i === blocks.length - 1} onClick={() => move(i, 1)}>▼</button>
              </div>
              <div className="flex-1 min-w-0">
                {blk.type === 'text' ? (
                  <textarea
                    className="w-full rounded-lg border border-black/15 px-2 py-1.5 text-sm"
                    rows={2}
                    placeholder="Nội dung đoạn văn…"
                    value={blk.text}
                    onChange={(e) => updateText(i, e.target.value)}
                  />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={blk.preview} alt="" className="max-h-56 rounded-lg object-cover" />
                )}
              </div>
              <button type="button" className="text-xs text-danger font-semibold flex-none" onClick={() => removeBlock(i)}>Xoá</button>
            </div>
          ))}
        </div>
      )}

      <div className="flex gap-2 flex-wrap items-center">
        <button type="button" className="btn btn-sm" onClick={addText}>+ Đoạn văn</button>
        <label className="btn btn-sm cursor-pointer">
          {compressing ? 'Đang nén ảnh…' : '+ Ảnh'}
          <input
            type="file" accept="image/*" className="hidden" disabled={compressing}
            onChange={(e) => { const f = e.target.files?.[0]; if (f) addImage(f); e.target.value = ''; }}
          />
        </label>
        <span className="text-xs text-ink/40">Kéo ☰ (hoặc bấm ▲▼) để sắp xếp. Ảnh tự động được nén trước khi đăng.</span>
      </div>

      {error && <p className="text-xs text-danger font-semibold">{error}</p>}
      <button className="btn btn-primary self-start" disabled={pending || compressing || !title.trim() || !blocks.length} onClick={submit} type="button">
        {pending ? 'Đang đăng…' : 'Đăng bài'}
      </button>
    </div>
  );
}
