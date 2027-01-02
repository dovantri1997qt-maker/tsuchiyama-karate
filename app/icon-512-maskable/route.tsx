import { ImageResponse } from 'next/og';
import { getCustomLogoUrl } from '@/lib/siteLogo';

export const dynamic = 'force-dynamic';

// Icon "maskable" cho PWA: nền phải phủ kín toàn bộ hình vuông (không bo góc) vì hệ điều hành
// sẽ tự cắt theo khung riêng (tròn, vuông bo, giọt nước...); phần nội dung (chữ 空, hoặc logo nếu
// admin đã tải lên) phải nằm gọn trong vùng an toàn ở giữa (~80% kích thước) để không bị cắt mất
// ở mọi kiểu khung.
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
        }}
      >
        {logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logoUrl} width={340} height={340} style={{ objectFit: 'contain' }} />
        ) : (
          <span style={{ color: '#b17a3e', fontSize: 220, fontWeight: 800 }}>空</span>
        )}
      </div>
    ),
    { width: 512, height: 512 }
  );
}
