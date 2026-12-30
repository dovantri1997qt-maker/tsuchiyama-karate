'use client';

import { useRef, useState, useTransition } from 'react';
import type { DocItem } from '@/lib/types';
import { fmtDateVN, youtubeId } from '@/lib/format';
import { addPdfDocument, addVideoDocument, deleteDocument } from './actions';

export default function TaiLieuClient({ docs, canEdit }: { docs: DocItem[]; canEdit: boolean }) {
  const pdfs = docs.filter((d) => d.kind === 'pdf');
  const videos = docs.filter((d) => d.kind === 'video');
  const [pending, start] = useTransition();
  const [pdfError, setPdfError] = useState('');
  const [videoError, setVideoError] = useState('');
  const pdfRef = useRef<HTMLFormElement>(null);
  const videoRef = useRef<HTMLFormElement>(null);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold">Tài liệu &amp; Bài quyền</h1>
        <p className="text-ink/60 text-sm mt-1">Tài liệu PDF của CLB và video hướng dẫn các bài quyền (kata).</p>
      </div>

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

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {pdfs.length ? pdfs.map((d) => (
            <div key={d.id} className="card flex flex-col gap-2">
              <div className="flex items-start gap-2">
                <span className="text-2xl flex-none">📄</span>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-sm truncate">{d.title}</h3>
                  {d.note && <p className="text-xs text-ink/60 mt-0.5">{d.note}</p>}
                  <p className="text-xs text-ink/40 mt-0.5">{fmtDateVN(d.created_at.slice(0, 10))}</p>
                </div>
              </div>
              <div className="flex gap-2 mt-1">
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
          )) : <p className="text-ink/50 col-span-full">(chưa có tài liệu nào)</p>}
        </div>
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

        <div className="grid sm:grid-cols-2 gap-4">
          {videos.length ? videos.map((d) => {
            const id = d.youtube_url ? youtubeId(d.youtube_url) : null;
            return (
              <div key={d.id} className="card flex flex-col gap-2">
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
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-sm">{d.title}</h3>
                    {d.note && <p className="text-xs text-ink/60 mt-0.5">{d.note}</p>}
                  </div>
                  {canEdit && (
                    <button
                      className="btn btn-sm btn-danger flex-none"
                      disabled={pending}
                      onClick={() => start(async () => {
                        if (confirm(`Xoá bài quyền "${d.title}"?`)) {
                          try { await deleteDocument(d.id, null); } catch (e: any) { alert(e.message); }
                        }
                      })}
                    >Xoá</button>
                  )}
                </div>
              </div>
            );
          }) : <p className="text-ink/50 col-span-full">(chưa có bài quyền nào)</p>}
        </div>
      </section>
    </div>
  );
}
