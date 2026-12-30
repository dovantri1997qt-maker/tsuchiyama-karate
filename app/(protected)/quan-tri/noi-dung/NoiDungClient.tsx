'use client';

import { useState, useTransition } from 'react';
import { saveContent, uploadContentPhoto } from './actions';

type DojoIntro = { title: string; body: string };
type Club = { name: string; address: string; schedule: string };
type Coach = { name: string; belt: string; bio: string; photo_url: string | null };
type Registration = { steps: string[] };

export default function NoiDungClient({
  dojoIntro, clubs, coaches, registration,
}: { dojoIntro: DojoIntro; clubs: Club[]; coaches: Coach[]; registration: Registration }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');

  const [intro, setIntro] = useState(dojoIntro);
  const [clubList, setClubList] = useState<Club[]>(clubs.length ? clubs : [{ name: '', address: '', schedule: '' }]);
  const [coachList, setCoachList] = useState<Coach[]>(coaches.length ? coaches : [{ name: '', belt: '', bio: '', photo_url: null }]);
  const [steps, setSteps] = useState<string>(registration.steps.join('\n'));

  function act(label: string, fn: () => Promise<any>) {
    start(async () => {
      setError(''); setSaved('');
      try { await fn(); setSaved(label + ' đã lưu.'); }
      catch (e: any) { setError(e.message); }
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-extrabold text-lg">Chỉnh sửa trang Giới thiệu</h1>
      {error && <p className="text-sm text-danger font-semibold">{error}</p>}
      {saved && !error && <p className="text-sm text-good font-semibold">{saved}</p>}

      <section className="card flex flex-col gap-2">
        <h2 className="font-bold">Giới thiệu võ đường</h2>
        <label className="field">Tiêu đề<input value={intro.title} onChange={(e) => setIntro({ ...intro, title: e.target.value })} /></label>
        <label className="field">Nội dung<textarea rows={4} value={intro.body} onChange={(e) => setIntro({ ...intro, body: e.target.value })} /></label>
        <button className="btn btn-primary w-fit" disabled={pending} onClick={() => act('Giới thiệu võ đường', () => saveContent('dojo_intro', intro))}>Lưu</button>
      </section>

      <section className="card flex flex-col gap-3">
        <h2 className="font-bold">Các câu lạc bộ</h2>
        {clubList.map((c, i) => (
          <div key={i} className="grid sm:grid-cols-4 gap-2 items-end border-b pb-3 last:border-0">
            <label className="field text-xs">Tên CLB<input value={c.name} onChange={(e) => setClubList(clubList.map((x, j) => j === i ? { ...x, name: e.target.value } : x))} /></label>
            <label className="field text-xs">Địa chỉ<input value={c.address} onChange={(e) => setClubList(clubList.map((x, j) => j === i ? { ...x, address: e.target.value } : x))} /></label>
            <label className="field text-xs">Lịch tập<input value={c.schedule} onChange={(e) => setClubList(clubList.map((x, j) => j === i ? { ...x, schedule: e.target.value } : x))} /></label>
            <button className="btn btn-sm btn-danger" onClick={() => setClubList(clubList.filter((_, j) => j !== i))}>Xoá</button>
          </div>
        ))}
        <div className="flex gap-2">
          <button className="btn btn-sm" onClick={() => setClubList([...clubList, { name: '', address: '', schedule: '' }])}>+ Thêm CLB</button>
          <button className="btn btn-primary" disabled={pending} onClick={() => act('Danh sách CLB', () => saveContent('clubs', clubList.filter((c) => c.name.trim())))}>Lưu</button>
        </div>
      </section>

      <section className="card flex flex-col gap-3">
        <h2 className="font-bold">Đội ngũ HLV</h2>
        {coachList.map((c, i) => (
          <div key={i} className="grid sm:grid-cols-5 gap-2 items-end border-b pb-3 last:border-0">
            <div className="flex items-center gap-2 sm:col-span-1">
              <div className="w-12 h-12 rounded-lg bg-black/5 flex items-center justify-center overflow-hidden flex-none">
                {c.photo_url ? <img src={c.photo_url} alt="" className="w-full h-full object-cover" /> : '👤'}
              </div>
              <input type="file" accept="image/*" className="text-xs" onChange={async (e) => {
                const f = e.target.files?.[0]; if (!f) return;
                const fd = new FormData(); fd.set('photo', f);
                act('Ảnh HLV', async () => {
                  const url = await uploadContentPhoto(fd);
                  setCoachList((cur) => cur.map((x, j) => j === i ? { ...x, photo_url: url } : x));
                });
              }} />
            </div>
            <label className="field text-xs">Tên<input value={c.name} onChange={(e) => setCoachList(coachList.map((x, j) => j === i ? { ...x, name: e.target.value } : x))} /></label>
            <label className="field text-xs">Cấp đai<input value={c.belt} onChange={(e) => setCoachList(coachList.map((x, j) => j === i ? { ...x, belt: e.target.value } : x))} /></label>
            <label className="field text-xs sm:col-span-1">Giới thiệu<input value={c.bio} onChange={(e) => setCoachList(coachList.map((x, j) => j === i ? { ...x, bio: e.target.value } : x))} /></label>
            <button className="btn btn-sm btn-danger" onClick={() => setCoachList(coachList.filter((_, j) => j !== i))}>Xoá</button>
          </div>
        ))}
        <div className="flex gap-2">
          <button className="btn btn-sm" onClick={() => setCoachList([...coachList, { name: '', belt: '', bio: '', photo_url: null }])}>+ Thêm HLV</button>
          <button className="btn btn-primary" disabled={pending} onClick={() => act('Đội ngũ HLV', () => saveContent('coaches', coachList.filter((c) => c.name.trim())))}>Lưu</button>
        </div>
      </section>

      <section className="card flex flex-col gap-2">
        <h2 className="font-bold">Cách đăng ký tham gia (mỗi dòng 1 bước)</h2>
        <textarea rows={5} value={steps} onChange={(e) => setSteps(e.target.value)} className="rounded-lg border border-black/15 px-3 py-2" />
        <button className="btn btn-primary w-fit" disabled={pending} onClick={() => act('Các bước đăng ký', () => saveContent('registration', { steps: steps.split('\n').map((s) => s.trim()).filter(Boolean) }))}>Lưu</button>
      </section>
    </div>
  );
}
