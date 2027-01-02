import { ImageResponse } from 'next/og';
import { getCustomLogoUrl } from '@/lib/siteLogo';

export const size = { width: 64, height: 64 };
export const contentType = 'image/png';
// Luôn đọc logo mới nhất từ database — không cache lúc build, để admin tự đổi logo ở trang
// /quan-tri/logo là thấy hiệu lực ngay, không cần build/deploy lại.
export const dynamic = 'force-dynamic';

export default async function Icon() {
  const logoUrl = await getCustomLogoUrl();
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          background: '#1e3a5f',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: 14,
        }}
      >
        {logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logoUrl} width={52} height={52} style={{ objectFit: 'contain' }} />
        ) : (
          <span style={{ color: '#b17a3e', fontSize: 36, fontWeight: 800 }}>空</span>
        )}
      </div>
    ),
    size
  );
}
