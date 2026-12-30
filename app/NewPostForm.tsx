'use client';

import { useState, useTransition } from 'react';
import { createPost } from './actions-posts';

type Block =
  | { id: string; type: 'text'; text: string }
  | { id: string; type: 'image'; file: File; preview: string };

let blockIdSeq = 0;
const newBlockId = () => `b${Date.now()}_${blockIdSeq++}`;

export default function NewPostForm() {
  const [title, setTitle] = useState('');
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [pending, start] = useTransition();
  const [error, setError] = useState('');
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);

  const addText = () => setBlocks((b) => [...b, { id: newBlockId(), type: 'text', text: '' }]);
  const addImage = (file: File) => setBlocks((b) => [...b, { id: newBlockId(), type: 'image', file, preview: URL.createObjectURL(file) }]);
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
        await createPost(fd);
        reset();
      } catch (e: any) {
        setError(e.message || 'Có lỗi xảy ra.');
      }
    });

  return (
    <div className="card flex flex-col gap-3">
      <h2 className="font-bold text-sm">Đăng hoạt động mới</h2>
      <label className="field text-sm">
        Tiêu đề
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="VD: Buổi tập cuối tuần" />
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
          + Ảnh
          <input
            type="file" accept="image/*" className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) addImage(f); e.target.value = ''; }}
          />
        </label>
        <span className="text-xs text-ink/40">Kéo ☰ (hoặc bấm ▲▼) để sắp xếp đoạn văn và ảnh theo thứ tự bạn muốn hiển thị.</span>
      </div>

      {error && <p className="text-xs text-danger font-semibold">{error}</p>}
      <button className="btn btn-primary self-start" disabled={pending || !title.trim() || !blocks.length} onClick={submit} type="button">
        {pending ? 'Đang đăng…' : 'Đăng bài'}
      </button>
    </div>
  );
}
