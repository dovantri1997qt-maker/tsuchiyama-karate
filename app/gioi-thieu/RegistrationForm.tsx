'use client';

import { useState, useTransition } from 'react';
import { submitRegistration } from './actions';

export default function RegistrationForm() {
  const [pending, start] = useTransition();
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  return (
    <div id="form-dang-ky" className="card scroll-mt-24">
      <h3 className="font-bold mb-3">Điền thông tin đăng ký</h3>
      {done ? (
        <p className="text-sm text-info font-semibold">
          Cảm ơn bạn đã đăng ký! CLB sẽ liên hệ lại với bạn sớm nhất qua thông tin bạn đã cung cấp.
        </p>
      ) : (
        <form
          id="dang-ky-form"
          action={(fd) =>
            start(async () => {
              setError('');
              try {
                await submitRegistration(fd);
                setDone(true);
              } catch (e: any) {
                setError(e.message || 'Có lỗi xảy ra, vui lòng thử lại.');
              }
            })
          }
          className="grid sm:grid-cols-2 gap-3"
        >
          <label className="field text-sm sm:col-span-2">
            Họ và tên*
            <input name="full_name" required placeholder="Nguyễn Văn A" />
          </label>
          <label className="field text-sm">
            Ngày tháng năm sinh
            <input name="dob" type="date" />
          </label>
          <label className="field text-sm">
            Số điện thoại liên hệ
            <input name="phone" placeholder="08x-xxxx-xxxx" />
          </label>
          <label className="field text-sm">
            Email
            <input name="email" type="email" placeholder="ban@email.com" />
          </label>
          <label className="field text-sm sm:col-span-2">
            Link Facebook
            <input name="facebook" type="url" placeholder="https://facebook.com/ten-cua-ban" />
          </label>
          {error && <p className="text-sm text-danger sm:col-span-2">{error}</p>}
          <button className="btn btn-primary w-fit sm:col-span-2" disabled={pending} type="submit">
            {pending ? 'Đang gửi...' : 'Gửi đăng ký'}
          </button>
        </form>
      )}
    </div>
  );
}
