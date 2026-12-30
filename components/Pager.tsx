'use client';

export default function Pager({
  page, totalPages, setPage,
}: { page: number; totalPages: number; setPage: (p: number) => void }) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-center gap-3 mt-1 no-print">
      <button type="button" className="btn btn-sm" disabled={page <= 0} onClick={() => setPage(Math.max(0, page - 1))}>‹ Trước</button>
      <span className="text-xs text-ink/60">Trang {page + 1}/{totalPages}</span>
      <button type="button" className="btn btn-sm" disabled={page >= totalPages - 1} onClick={() => setPage(Math.min(totalPages - 1, page + 1))}>Sau ›</button>
    </div>
  );
}
