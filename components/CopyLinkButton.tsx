'use client';

import { useState } from 'react';

/** Copy đường link của 1 bài để chia sẻ ra ngoài (Facebook, Zalo…) — dùng chung cho Bảng tin & Hoạt động.
 * Khách chưa đăng nhập cũng dùng được. */
export default function CopyLinkButton({ path, size = 'sm' }: { path: string; size?: 'sm' | 'md' }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    const url = `${window.location.origin}${path}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Trình duyệt chặn Clipboard API (hiếm gặp) — dùng cách cũ để vẫn copy được.
      const el = document.createElement('textarea');
      el.value = url;
      el.style.position = 'fixed';
      el.style.opacity = '0';
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button
      type="button"
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); copy(); }}
      className={`inline-flex items-center gap-1 rounded-full font-semibold bg-black/5 text-ink/60 hover:bg-black/10 transition
        ${size === 'sm' ? 'text-xs px-2.5 py-1' : 'text-sm px-3 py-1.5'}`}
    >
      {copied ? '✅ Đã copy' : '🔗 Copy link'}
    </button>
  );
}
