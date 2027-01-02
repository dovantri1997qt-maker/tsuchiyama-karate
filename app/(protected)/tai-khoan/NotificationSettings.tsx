'use client';

import { useEffect, useState, useTransition } from 'react';
import { subscribePush, unsubscribePush } from './push-actions';

// Chuyển khoá công khai VAPID (dạng base64url) sang Uint8Array — định dạng PushManager.subscribe() cần.
function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i++) outputArray[i] = rawData.charCodeAt(i);
  return outputArray;
}

type Status = 'checking' | 'unsupported' | 'off' | 'on' | 'blocked';

export default function NotificationSettings({ initiallyOn }: { initiallyOn: boolean }) {
  const [status, setStatus] = useState<Status>('checking');
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined' || !('Notification' in window) || !('serviceWorker' in navigator) || !('PushManager' in window)) {
      setStatus('unsupported');
      return;
    }
    if (Notification.permission === 'denied') {
      setStatus('blocked');
      return;
    }
    setStatus(initiallyOn && Notification.permission === 'granted' ? 'on' : 'off');
  }, [initiallyOn]);

  function enable() {
    setError('');
    startTransition(async () => {
      try {
        const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
        if (!publicKey) throw new Error('Website chưa cấu hình xong chức năng thông báo. Vui lòng báo admin.');

        const permission = await Notification.requestPermission();
        if (permission !== 'granted') {
          setStatus(permission === 'denied' ? 'blocked' : 'off');
          return;
        }

        const reg = await navigator.serviceWorker.ready;
        let sub = await reg.pushManager.getSubscription();
        if (!sub) {
          sub = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(publicKey),
          });
        }
        const json = sub.toJSON();
        await subscribePush({
          endpoint: json.endpoint!,
          keys: { p256dh: json.keys!.p256dh, auth: json.keys!.auth },
        });
        setStatus('on');
      } catch (e: any) {
        setError(e?.message || 'Không thể bật thông báo trên thiết bị này.');
      }
    });
  }

  function disable() {
    setError('');
    startTransition(async () => {
      try {
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.getSubscription();
        if (sub) {
          await unsubscribePush(sub.endpoint);
          await sub.unsubscribe();
        }
        setStatus('off');
      } catch (e: any) {
        setError(e?.message || 'Không thể tắt thông báo.');
      }
    });
  }

  if (status === 'unsupported') return null; // trình duyệt quá cũ / không hỗ trợ — ẩn luôn cho gọn.

  return (
    <section className="card flex flex-col gap-2">
      <h2 className="font-bold">🔔 Thông báo đẩy</h2>
      {status === 'checking' && <p className="text-sm text-ink/50">Đang kiểm tra...</p>}
      {status === 'blocked' && (
        <p className="text-sm text-ink/60">
          Trình duyệt của bạn đang <b>chặn</b> thông báo cho trang này. Vào cài đặt trình duyệt (biểu tượng ổ khoá
          cạnh địa chỉ web) để bật lại quyền thông báo, rồi tải lại trang.
        </p>
      )}
      {status === 'off' && (
        <>
          <p className="text-sm text-ink/60">
            Bật để nhận thông báo ngay trên điện thoại/máy tính khi có tin nhắn riêng mới hoặc bài viết mới trên
            Bảng tin — kể cả khi không mở web.
          </p>
          <button className="btn btn-primary w-fit" onClick={enable} disabled={pending}>
            {pending ? 'Đang bật...' : 'Bật thông báo'}
          </button>
        </>
      )}
      {status === 'on' && (
        <>
          <p className="text-sm text-good">✓ Đã bật thông báo trên thiết bị này.</p>
          <button className="btn btn-sm w-fit" onClick={disable} disabled={pending}>
            {pending ? 'Đang tắt...' : 'Tắt thông báo trên thiết bị này'}
          </button>
        </>
      )}
      {error && <p className="text-sm text-danger">{error}</p>}
    </section>
  );
}
