import { ImageResponse } from 'next/og';
import { getCustomLogoUrl } from '@/lib/siteLogo';

export const dynamic = 'force-dynamic';

// Icon PWA 192x192 — cùng phong cách với app/icon.tsx (favicon), dùng cho manifest.ts.
export async function GET() {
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
          borderRadius: 40,
        }}
      >
        {logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logoUrl} width={160} height={160} style={{ objectFit: 'contain' }} />
        ) : (
          <span style={{ color: '#b17a3e', fontSize: 108, fontWeight: 800 }}>空</span>
        )}
      </div>
    ),
    { width: 192, height: 192 }
  );
}
