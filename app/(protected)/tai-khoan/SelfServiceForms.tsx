'use client';

import { useState, useTransition } from 'react';
import { changeMyPassword, changeMyEmail } from './actions';

export default function SelfServiceForms({ currentEmail }: { currentEmail: string }) {
  const [pending, startTransition] = useTransition();

  const [showPw, setShowPw] = useState(false);
  const [pwOld, setPwOld] = useState('');
  const [pwNew, setPwNew] = useState('');
  const [pwConfirm, setPwConfirm] = useState('');
  const [pwMsg, setPwMsg] = useState('');
  const [pwErr, setPwErr] = useState('');

  const [showEmail, setShowEmail] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [emailMsg, setEmailMsg] = useState('');
  const [emailErr, setEmailErr] = useState('');

  function cancelPassword() {
    setShowPw(false);
    setPwOld('');
    setPwNew('');
    setPwConfirm('');
    setPwErr('');
    setPwMsg('');
  }

  function submitPassword() {
    setPwErr('');
    setPwMsg('');
    if (pwNew !== pwConfirm) {
      setPwErr('Mật khẩu mới nhập lại không khớp.');
      return;
    }
    startTransition(async () => {
      try {
        await changeMyPassword(pwOld, pwNew);
        setPwMsg('Đổi mật khẩu thành công.');
        setPwOld('');
        setPwNew('');
        setPwConfirm('');
      } catch (e) {
        setPwErr(e instanceof Error ? e.message : 'Có lỗi xảy ra, thử lại nhé.');
      }
    });
  }

  function cancelEmail() {
    setShowEmail(false);
    setNewEmail('');
    setEmailErr('');
    setEmailMsg('');
  }

  function submitEmail() {
    setEmailErr('');
    setEmailMsg('');
    const target = newEmail;
    startTransition(async () => {
      try {
        await changeMyEmail(target);
        setEmailMsg(
          `Đã gửi email xác nhận tới ${target}. Vui lòng mở hộp thư (kể cả mục spam) và bấm vào liên kết xác nhận để hoàn tất đổi email — email đăng nhập chỉ thay đổi sau khi xác nhận.`
        );
        setNewEmail('');
      } catch (e) {
        setEmailErr(e instanceof Error ? e.message : 'Có lỗi xảy ra, thử lại nhé.');
      }
    });
  }

  return (
    <>
      <section className="card flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h2 className="font-bold">Đổi mật khẩu</h2>
            {!showPw && <p className="text-xs text-ink/50">Cần nhập đúng mật khẩu cũ để xác minh.</p>}
          </div>
          {!showPw && (
            <button className="btn btn-sm flex-none" onClick={() => setShowPw(true)}>✏️ Đổi mật khẩu</button>
          )}
        </div>
        {showPw && (
          <>
            <div className="field grid sm:grid-cols-3 gap-3">
              <label>
                Mật khẩu cũ
                <input
                  type="password"
                  value={pwOld}
                  onChange={(e) => setPwOld(e.target.value)}
                  autoComplete="current-password"
                />
              </label>
              <label>
                Mật khẩu mới
                <input
                  type="password"
                  value={pwNew}
                  onChange={(e) => setPwNew(e.target.value)}
                  autoComplete="new-password"
                  placeholder="Ít nhất 6 ký tự"
                />
              </label>
              <label>
                Nhập lại mật khẩu mới
                <input
                  type="password"
                  value={pwConfirm}
                  onChange={(e) => setPwConfirm(e.target.value)}
                  autoComplete="new-password"
                />
              </label>
            </div>
            {pwErr && <p className="text-sm text-danger">{pwErr}</p>}
            {pwMsg && <p className="text-sm text-good">{pwMsg}</p>}
            <div className="flex items-center gap-2">
              <button
                className="btn btn-primary w-fit"
                disabled={pending || !pwOld || !pwNew || !pwConfirm}
                onClick={submitPassword}
              >
                {pending ? 'Đang xử lý…' : 'Đổi mật khẩu'}
              </button>
              <button type="button" className="btn w-fit" disabled={pending} onClick={cancelPassword}>
                Đóng
              </button>
            </div>
          </>
        )}
      </section>

      <section className="card flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h2 className="font-bold">Đổi / bổ sung email đăng nhập</h2>
            <p className="text-xs text-ink/50">
              Email hiện tại: <b>{currentEmail || '(chưa có)'}</b>
              {!showEmail && ' . Nên dùng email thật bạn hay dùng để có thể nhận được email đặt lại mật khẩu khi cần.'}
            </p>
          </div>
          {!showEmail && (
            <button className="btn btn-sm flex-none" onClick={() => setShowEmail(true)}>✏️ Đổi email</button>
          )}
        </div>
        {showEmail && (
          <>
            <div className="field">
              <label>
                Email mới
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="ten@gmail.com"
                />
              </label>
            </div>
            {emailErr && <p className="text-sm text-danger">{emailErr}</p>}
            {emailMsg && <p className="text-sm text-good">{emailMsg}</p>}
            <div className="flex items-center gap-2">
              <button className="btn btn-primary w-fit" disabled={pending || !newEmail} onClick={submitEmail}>
                {pending ? 'Đang xử lý…' : 'Đổi email'}
              </button>
              <button type="button" className="btn w-fit" disabled={pending} onClick={cancelEmail}>
                Đóng
              </button>
            </div>
          </>
        )}
      </section>
    </>
  );
}
