import { ImageResponse } from 'next/og';
import { SITE_NAME } from '@/lib/site';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          background: 'linear-gradient(135deg, #1e3a5f 0%, #152a46 100%)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
        }}
      >
        <span
          style={{
            position: 'absolute',
            right: -40,
            top: -60,
            fontSize: 420,
            fontWeight: 800,
            color: 'rgba(255,255,255,0.06)',
          }}
        >
          空手
        </span>
        <span style={{ fontSize: 22, letterSpacing: 6, color: '#b17a3e', fontWeight: 700 }}>
          VÕ ĐƯỜNG CỦA CHÚNG TA
        </span>
        <span style={{ fontSize: 72, fontWeight: 800, color: '#ffffff', marginTop: 16 }}>{SITE_NAME.toUpperCase()}</span>
        <span style={{ fontSize: 26, color: 'rgba(255,255,255,0.75)', marginTop: 20 }}>
          Võ đường &amp; câu lạc bộ Karate tại Nhật Bản
        </span>
      </div>
    ),
    size
  );
}
