'use client';

import { useState } from 'react';

export type DragItem = { id: string; label: string };

// Danh sách kéo-thả để đổi thứ tự + ẩn/hiện từng khối, dùng chung cho các trang bố cục cố định.
export default function DragList({
  items, hidden, onReorder, onToggleHidden,
}: {
  items: DragItem[];
  hidden: Set<string>;
  onReorder: (newOrderIds: string[]) => void;
  onToggleHidden: (id: string) => void;
}) {
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);

  function handleDrop(targetId: string) {
    setOverId(null);
    if (!dragId || dragId === targetId) { setDragId(null); return; }
    const ids = items.map((i) => i.id);
    const from = ids.indexOf(dragId);
    const to = ids.indexOf(targetId);
    if (from === -1 || to === -1) { setDragId(null); return; }
    ids.splice(from, 1);
    ids.splice(to, 0, dragId);
    onReorder(ids);
    setDragId(null);
  }

  return (
    <div className="flex flex-col gap-1.5">
      {items.map((item) => (
        <div
          key={item.id}
          draggable
          onDragStart={() => setDragId(item.id)}
          onDragOver={(e) => { e.preventDefault(); setOverId(item.id); }}
          onDragLeave={() => setOverId((id) => (id === item.id ? null : id))}
          onDrop={() => handleDrop(item.id)}
          onDragEnd={() => { setDragId(null); setOverId(null); }}
          className={`flex items-center gap-2 rounded-lg border px-3 py-2 bg-white transition cursor-grab active:cursor-grabbing
            ${hidden.has(item.id) ? 'opacity-50' : ''}
            ${overId === item.id ? 'border-navy border-2' : 'border-black/10'}`}
        >
          <span className="text-ink/30 select-none text-sm" title="Kéo để đổi vị trí">☰</span>
          <span className="flex-1 text-sm font-semibold">{item.label}</span>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => onToggleHidden(item.id)}
          >
            {hidden.has(item.id) ? '🚫 Đang ẩn' : '👁 Đang hiện'}
          </button>
        </div>
      ))}
    </div>
  );
}
