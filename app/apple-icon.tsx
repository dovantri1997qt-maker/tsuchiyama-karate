import { ImageResponse } from 'next/og';
import { getCustomLogoUrl } from '@/lib/siteLogo';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';
export const dynamic = 'force-dynamic';

// Next.js tự nhận file này và thêm thẻ <link rel="apple-touch-icon"> — icon khi lưu vào
// màn hình chính trên iPhone/iPad.
export default async function AppleIcon() {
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
        }}
      >
        {logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logoUrl} width={150} height={150} style={{ objectFit: 'contain' }} />
        ) : (
          <span style={{ color: '#b17a3e', fontSize: 100, fontWeight: 800 }}>空</span>
        )}
      </div>
    ),
    size
  );
}
