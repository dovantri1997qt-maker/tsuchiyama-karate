'use client';

import { useRef, useState, useTransition } from 'react';
import type { DocItem } from '@/lib/types';
import { fmtDateVN, normalizeSearch, youtubeId } from '@/lib/format';
import { addPdfDocument, addVideoDocument, deleteDocument } from './actions';

function Pager({ page, totalPages, setPage }: { page: number; totalPages: number; setPage: (p: number) => void }) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-center gap-3 mt-1">
      <button type="button" className="btn btn-sm" disabled={page <= 0} onClick={() => setPage(Math.max(0, page - 1))}>‹ Trước</button>
      <span className="text-xs text-ink/60">Trang {page + 1}/{totalPages}</span>
      <button type="button" className="btn btn-sm" disabled={page >= totalPages - 1} onClick={() => setPage(Math.min(totalPages - 1, page + 1))}>Sau ›</button>
    </div>
  );
}

export default function TaiLieuClient({ docs, canEdit }: { docs: DocItem[]; canEdit: boolean }) {
  // Tìm theo tên bài hoặc nội dung ghi chú (không phân biệt có dấu/không dấu).
  const [q, setQ] = useState('');
  const needle = normalizeSearch(q).trim();
  const matches = (d: DocItem) => !needle || normalizeSearch(`${d.title} ${d.note || ''}`).includes(needle);
  const pdfs = docs.filter((d) => d.kind === 'pdf' && matches(d));
  const videos = docs.filter((d) => d.kind === 'video' && matches(d));
  const [pending, start] = useTransition();
  const [pdfError, setPdfError] = useState('');
  const [videoError, setVideoError] = useState('');
  const pdfRef = useRef<HTMLFormElement>(null);
  const videoRef = useRef<HTMLFormElement>(null);
  // Danh sách chỉ hiện tiêu đề cho gọn — bấm vào mới mở ra xem nội dung đầy đủ.
  const [openIds, setOpenIds] = useState<Set<string>>(new Set());
  const toggle = (id: string) => setOpenIds((s) => {
    const next = new Set(s);
    next.has(id) ? next.delete(id) : next.add(id);
    return next;
  });

  // Nếu có quá nhiều bài đăng, chỉ hiện từng trang ~5 bài, bấm để chuyển trang.
  const PAGE_SIZE = 5;
  const [pdfPage, setPdfPage] = useState(0);
  const [videoPage, setVideoPage] = useState(0);
  const pdfTotalPages = Math.max(1, Math.ceil(pdfs.length / PAGE_SIZE));
  const videoTotalPages = Math.max(1, Math.ceil(videos.length / PAGE_SIZE));
  const pdfPageSafe = Math.min(pdfPage, pdfTotalPages - 1);
  const videoPageSafe = Math.min(videoPage, videoTotalPages - 1);
  const pdfPageItems = pdfs.slice(pdfPageSafe * PAGE_SIZE, pdfPageSafe * PAGE_SIZE + PAGE_SIZE);
  const videoPageItems = videos.slice(videoPageSafe * PAGE_SIZE, videoPageSafe * PAGE_SIZE + PAGE_SIZE);


  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold">Tài liệu &amp; Bài quyền</h1>
        <p className="text-ink/60 text-sm mt-1">Tài liệu PDF của CLB và video hướng dẫn các bài quyền (kata).</p>
      </div>

      <input
        value={q}
        onChange={(e) => { setQ(e.target.value); setPdfPage(0); setVideoPage(0); }}
        placeholder="🔎 Tìm theo tên bài hoặc nội dung…"
        className="w-full rounded-xl border border-black/15 px-3 py-2 text-sm"
      />

      {/* --- Tài liệu PDF --- */}
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-extrabold">📄 Tài liệu</h2>

        {canEdit && (
          <form
            ref={pdfRef}
            className="card grid sm:grid-cols-2 gap-3 field"
            action={(fd) =>
              start(async () => {
                setPdfError('');
                try { await addPdfDocument(fd); pdfRef.current?.reset(); }
                catch (e: any) { setPdfError(e.message || 'Có lỗi xảy ra.'); }
              })
            }
          >
            <label>Tên tài liệu*<input name="title" required placeholder="VD: Nội quy CLB" /></label>
            <label>File PDF*<input name="file" type="file" accept="application/pdf" required /></label>
            <label className="sm:col-span-2">Ghi chú<input name="note" placeholder="Mô tả ngắn (không bắt buộc)" /></label>
            {pdfError && <p className="text-danger text-sm sm:col-span-2">{pdfError}</p>}
            <button className="btn btn-primary w-fit sm:col-span-2" disabled={pending} type="submit">
              {pending ? 'Đang tải lên…' : 'Tải lên tài liệu'}
            </button>
          </form>
        )}

        <div className="flex flex-col gap-2">
          {pdfs.length ? pdfPageItems.map((d) => {
            const open = openIds.has(d.id);
            return (
              <div key={d.id} className="card !p-0 overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggle(d.id)}
                  className="w-full flex items-center gap-2 p-3 text-left hover:bg-black/[0.03] transition"
                >
                  <span className="text-xl flex-none">📄</span>
                  <span className="flex-1 min-w-0 font-bold text-sm truncate">{d.title}</span>
                  <span className="text-xs text-ink/40 flex-none">{fmtDateVN(d.created_at.slice(0, 10))}</span>
                  <span className={`flex-none transition-transform ${open ? 'rotate-180' : ''}`}>▾</span>
                </button>
                {open && (
                  <div className="px-3 pb-3 flex flex-col gap-2 border-t border-black/5 pt-2">
                    {d.note && <p className="text-xs text-ink/60">{d.note}</p>}
                    <div className="flex gap-2">
                      <a href={d.file_url || '#'} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-primary flex-1 text-center">Xem / Tải xuống</a>
                      {canEdit && (
                        <button
                          className="btn btn-sm btn-danger"
                          disabled={pending}
                          onClick={() => start(async () => {
                            if (confirm(`Xoá tài liệu "${d.title}"?`)) {
                              try { await deleteDocument(d.id, d.file_url); } catch (e: any) { alert(e.message); }
                            }
                          })}
                        >Xoá</button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          }) : <p className="text-ink/50">{needle ? '(không tìm thấy tài liệu phù hợp)' : '(chưa có tài liệu nào)'}</p>}
        </div>
        <Pager page={pdfPageSafe} totalPages={pdfTotalPages} setPage={setPdfPage} />
      </section>

      {/* --- Bài quyền (video) --- */}
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-extrabold">🥋 Bài quyền (video)</h2>

        {canEdit && (
          <form
            ref={videoRef}
            className="card grid sm:grid-cols-2 gap-3 field"
            action={(fd) =>
              start(async () => {
                setVideoError('');
                try { await addVideoDocument(fd); videoRef.current?.reset(); }
                catch (e: any) { setVideoError(e.message || 'Có lỗi xảy ra.'); }
              })
            }
          >
            <label>Tên bài quyền*<input name="title" required placeholder="VD: Heian Shodan" /></label>
            <label>Link YouTube*<input name="youtube_url" required placeholder="https://youtube.com/watch?v=..." /></label>
            <label className="sm:col-span-2">Ghi chú<input name="note" placeholder="Mô tả ngắn (không bắt buộc)" /></label>
            {videoError && <p className="text-danger text-sm sm:col-span-2">{videoError}</p>}
            <button className="btn btn-primary w-fit sm:col-span-2" disabled={pending} type="submit">
              {pending ? 'Đang thêm…' : 'Thêm bài quyền'}
            </button>
          </form>
        )}

        <div className="flex flex-col gap-2">
          {videos.length ? videoPageItems.map((d) => {
            const id = d.youtube_url ? youtubeId(d.youtube_url) : null;
            const open = openIds.has(d.id);
            return (
              <div key={d.id} className="card !p-0 overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggle(d.id)}
                  className="w-full flex items-center gap-2 p-3 text-left hover:bg-black/[0.03] transition"
                >
                  <span className="text-xl flex-none">🥋</span>
                  <span className="flex-1 min-w-0 font-bold text-sm truncate">{d.title}</span>
                  <span className={`flex-none transition-transform ${open ? 'rotate-180' : ''}`}>▾</span>
                </button>
                {open && (
                  <div className="px-3 pb-3 flex flex-col gap-2 border-t border-black/5 pt-2">
                    {id ? (
                      <div className="aspect-video rounded-xl overflow-hidden bg-black">
                        <iframe
                          className="w-full h-full"
                          src={`https://www.youtube.com/embed/${id}`}
                          title={d.title}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      </div>
                    ) : (
                      <a href={d.youtube_url || '#'} target="_blank" rel="noopener noreferrer" className="btn btn-sm">Mở video</a>
                    )}
                    {d.note && <p className="text-xs text-ink/60">{d.note}</p>}
                    {canEdit && (
                      <button
                        className="btn btn-sm btn-danger w-fit"
                        disabled={pending}
                        onClick={() => start(async () => {
                          if (confirm(`Xoá bài quyền "${d.title}"?`)) {
                            try { await deleteDocument(d.id, null); } catch (e: any) { alert(e.message); }
                          }
                        })}
                      >Xoá</button>
                    )}
                  </div>
                )}
              </div>
            );
          }) : <p className="text-ink/50">{needle ? '(không tìm thấy bài quyền phù hợp)' : '(chưa có bài quyền nào)'}</p>}
        </div>
        <Pager page={videoPageSafe} totalPages={videoTotalPages} setPage={setVideoPage} />
      </section>
    </div>
  );
}
