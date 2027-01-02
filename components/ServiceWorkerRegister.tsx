'use client';

import { useEffect } from 'react';

// Đăng ký Service Worker ngay khi vào web — điều kiện bắt buộc để:
// 1) trình duyệt cho phép "Thêm vào màn hình chính" (cài app — PWA), và
// 2) nhận được thông báo đẩy (push notification).
// Chạy cho mọi người (kể cả khách chưa đăng nhập) vì bước cài app không yêu cầu đăng nhập.
export default function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Im lặng bỏ qua (ví dụ: đang ở chế độ duyệt riêng tư không hỗ trợ) — không ảnh hưởng web chính.
    });
  }, []);
  return null;
}
