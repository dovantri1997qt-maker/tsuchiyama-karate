'use client';

import { useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { uploadAppLogo, resetAppLogo } from './actions';

export default function LogoClient({ currentLogoUrl }: { currentLogoUrl: string | null }) {
  const [logoUrl, setLogoUrl] = useState(currentLogoUrl);
  const [preview, setPreview] = useState('');
  const [pending, start] = useTransition();
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function pickFile() {
    fileInputRef.current?.click();
  }

  function handleFile(f: File) {
    setError('');
    setSaved(false);
    setPreview(URL.createObjectURL(f));
    start(async () => {
      try {
        const fd = new FormData();
        fd.set('logo', f);
        const url = await uploadAppLogo(fd);
        setLogoUrl(url);
        setSaved(true);
      } catch (e: any) {
        setError(e.message || 'Có lỗi xảy ra, thử lại nhé.');
      } finally {
        setPreview('');
      }
    });
  }

  function handleReset() {
    if (!confirm('Khôi phục lại logo mặc định (chữ "空")? Ảnh đang dùng sẽ bị xóa.')) return;
    setError('');
    setSaved(false);
    start(async () => {
      try {
        await resetAppLogo();
        setLogoUrl(null);
      } catch (e: any) {
        setError(e.message || 'Có lỗi xảy ra, thử lại nhé.');
      }
    });
  }

  const shown = preview || logoUrl;

  return (
    <div className="flex flex-col gap-4 max-w-xl">
      <div>
        <Link href="/tai-khoan" className="text-sm text-ink/50 hover:text-ink">← Quay lại Tài khoản</Link>
        <h1 className="font-extrabold text-xl mt-1">Đổi logo app</h1>
        <p className="text-sm text-ink/60 mt-1">
          Logo này hiện ở icon tab trình duyệt, và icon app khi thành viên lưu trang web ra màn hình chính
          điện thoại (PWA). Nên dùng ảnh vuông, nét, nền trong suốt nếu có (PNG) để hiển thị đẹp ở mọi kích thước.
        </p>
      </div>

      <div className="card flex flex-col gap-3">
        <div className="flex items-center gap-4">
          <div className="w-20 h-20 rounded-2xl bg-navy flex items-center justify-center overflow-hidden flex-none">
            {shown ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={shown} alt="" className="w-full h-full object-contain p-2" />
            ) : (
              <span className="text-gold font-extrabold text-3xl">空</span>
            )}
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-sm font-semibold">
              {logoUrl ? 'Đang dùng logo bạn tải lên' : 'Đang dùng logo mặc định (chữ "空")'}
            </span>
            <span className="text-xs text-ink/50">Xem trước ở trên là khung favicon/icon thực tế (nền xanh navy).</span>
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          disabled={pending}
          onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ''; }}
        />

        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-sm btn-primary" disabled={pending} onClick={pickFile}>
            {pending ? 'Đang lưu…' : '📷 Tải logo mới lên'}
          </button>
          {logoUrl && (
            <button type="button" className="btn btn-sm btn-danger" disabled={pending} onClick={handleReset}>
              Khôi phục logo mặc định
            </button>
          )}
        </div>

        {saved && <p className="text-xs text-good font-semibold">Đã lưu logo mới — icon sẽ đổi ngay lần tải trang tiếp theo.</p>}
        {error && <p className="text-xs text-danger font-semibold">{error}</p>}

        <p className="text-xs text-ink/40">
          Lưu ý: icon tab trình duyệt và icon PWA khi cài mới sẽ đổi ngay. Với điện thoại đã lưu app ra màn hình
          chính từ trước, có thể cần xóa và lưu lại thì icon mới mới hiện (đây là giới hạn của iOS/Android, không
          phải lỗi của web).
        </p>
      </div>
    </div>
  );
}
