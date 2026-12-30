import { ImageResponse } from 'next/og';

export const size = { width: 64, height: 64 };
export const contentType = 'image/png';

export default function Icon() {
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
        <span style={{ color: '#b17a3e', fontSize: 36, fontWeight: 800 }}>空</span>
      </div>
    ),
    size
  );
}
