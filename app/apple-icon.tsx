import { ImageResponse } from 'next/og';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

// Next.js tự nhận file này và thêm thẻ <link rel="apple-touch-icon"> — icon khi lưu vào
// màn hình chính trên iPhone/iPad.
export default function AppleIcon() {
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
        <span style={{ color: '#b17a3e', fontSize: 100, fontWeight: 800 }}>空</span>
      </div>
    ),
    size
  );
}
