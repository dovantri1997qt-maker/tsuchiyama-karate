// Service Worker của Tsuchiyama Karate — bắt buộc phải có để web cài được thành app (PWA)
// và để nhận thông báo đẩy (push notification) kể cả khi không mở tab web.
// Cố tình giữ tối giản: KHÔNG cache nội dung trang (tránh hiện dữ liệu cũ/lỗi thời vì
// thông tin CLB thay đổi thường xuyên) — chỉ lo 2 việc: nhận thông báo đẩy, và cho phép cài app.

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// Bắt buộc phải có 1 fetch handler để trình duyệt coi là "installable" (đủ điều kiện cài app);
// ở đây chỉ chuyển tiếp y nguyên request ra mạng, không can thiệp/caching gì thêm.
self.addEventListener('fetch', (event) => {
  event.respondWith(fetch(event.request));
});

// Nhận thông báo đẩy từ server (qua thư viện web-push) và hiển thị lên màn hình.
self.addEventListener('push', (event) => {
  let data = { title: 'Tsuchiyama Karate', body: 'Bạn có thông báo mới.', url: '/' };
  try {
    if (event.data) data = { ...data, ...event.data.json() };
  } catch {
    // bỏ qua nếu payload không phải JSON hợp lệ
  }

  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: '/icon-192',
      badge: '/icon-192',
      data: { url: data.url || '/' },
    })
  );
});

// Bấm vào thông báo: mở/chuyển tới tab web hiện có (nếu có) hoặc mở tab mới, tới đúng trang liên quan.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientsList) => {
      for (const client of clientsList) {
        const clientUrl = new URL(client.url);
        if (clientUrl.origin === self.location.origin && 'focus' in client) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(targetUrl);
    })
  );
});
