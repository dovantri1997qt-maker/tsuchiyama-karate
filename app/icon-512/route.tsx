import { ImageResponse } from 'next/og';

export const dynamic = 'force-static';

// Icon PWA 512x512 — cùng phong cách với app/icon.tsx (favicon), dùng cho manifest.ts.
export async function GET() {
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
          borderRadius: 108,
        }}
      >
        <span style={{ color: '#b17a3e', fontSize: 288, fontWeight: 800 }}>空</span>
      </div>
    ),
    { width: 512, height: 512 }
  );
}
