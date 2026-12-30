'use client';

import { useState, useTransition } from 'react';
import { saveContent, uploadContentPhoto } from './actions';
import DragList from '@/components/DragList';
import { HOME_BLOCKS, ABOUT_BLOCKS, resolveOrder, type PageLayoutSettings } from '@/lib/pageLayout';

type Brand = { logo_url?: string | null; name?: string; tagline?: string };
type HomeContent = {
  hero_eyebrow?: string; hero_title?: string; hero_image?: string | null;
  group_photo?: string | null;
  intro_heading?: string; intro_body?: string; intro_cta_text?: string;
  training_photo?: string | null;
  cta2_heading?: string; cta2_body?: string; cta2_button_text?: string;
  connect_heading?: string; connect_button_text?: string;
};
type DojoIntro = { title: string; body: string };
type Club = { name: string; address: string; schedule: string; note?: string; image_url?: string | null };
type Coach = {
  name: string; belt: string; bio: string; photo_url: string | null;
  facebook?: string; tiktok?: string; phone?: string; email?: string;
};
type Registration = { steps: string[]; contact_link?: string; map_address?: string };

function PhotoField({
  label, url, onUpload,
}: { label: string; url?: string | null; onUpload: (url: string) => void }) {
  const [pending, start] = useTransition();
  return (
    <div className="flex items-center gap-2">
      <div className="w-16 h-16 rounded-lg bg-black/5 flex items-center justify-center overflow-hidden flex-none">
        {url ? <img src={url} alt="" className="w-full h-full object-cover" /> : '🖼️'}
      </div>
      <label className="field text-xs flex-1">
        {label}
        <input type="file" accept="image/*" disabled={pending} onChange={(e) => {
          const f = e.target.files?.[0]; if (!f) return;
          const fd = new FormData(); fd.set('photo', f);
          start(async () => { onUpload(await uploadContentPhoto(fd)); });
        }} />
      </label>
    </div>
  );
}

export default function NoiDungClient({
  brand, home, dojoIntro, clubs, coaches, registration, pageLayout,
}: { brand: Brand; home: HomeContent; dojoIntro: DojoIntro; clubs: Club[]; coaches: Coach[]; registration: Registration; pageLayout: PageLayoutSettings }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');

  const [homeOrder, setHomeOrder] = useState<string[]>(resolveOrder(HOME_BLOCKS.map((b) => b.id), pageLayout.home?.order));
  const [homeHidden, setHomeHidden] = useState<Set<string>>(new Set(pageLayout.home?.hidden || []));
  const [aboutOrder, setAboutOrder] = useState<string[]>(resolveOrder(ABOUT_BLOCKS.map((b) => b.id), pageLayout.about?.order));
  // Mục Đội ngũ HLV đã có ở trang chủ nên mặc định ẩn ở trang Giới thiệu, cho tới khi admin tự chỉnh lại.
  const [aboutHidden, setAboutHidden] = useState<Set<string>>(new Set(pageLayout.about ? pageLayout.about.hidden : ['coaches']));

  function saveLayout(next: PageLayoutSettings) {
    act('Bố cục trang', () => saveContent('page_layout', next));
  }
  function updateHomeOrder(order: string[]) {
    setHomeOrder(order);
    saveLayout({ home: { order, hidden: Array.from(homeHidden) }, about: { order: aboutOrder, hidden: Array.from(aboutHidden) } });
  }
  function toggleHomeHidden(id: string) {
    const next = new Set(homeHidden);
    next.has(id) ? next.delete(id) : next.add(id);
    setHomeHidden(next);
    saveLayout({ home: { order: homeOrder, hidden: Array.from(next) }, about: { order: aboutOrder, hidden: Array.from(aboutHidden) } });
  }
  function updateAboutOrder(order: string[]) {
    setAboutOrder(order);
    saveLayout({ home: { order: homeOrder, hidden: Array.from(homeHidden) }, about: { order, hidden: Array.from(aboutHidden) } });
  }
  function toggleAboutHidden(id: string) {
    const next = new Set(aboutHidden);
    next.has(id) ? next.delete(id) : next.add(id);
    setAboutHidden(next);
    saveLayout({ home: { order: homeOrder, hidden: Array.from(homeHidden) }, about: { order: aboutOrder, hidden: Array.from(next) } });
  }

  const [brandState, setBrandState] = useState<Brand>(brand);
  const [homeState, setHomeState] = useState<HomeContent>(home);
  const [intro, setIntro] = useState(dojoIntro);
  const [clubList, setClubList] = useState<Club[]>(clubs.length ? clubs : [{ name: '', address: '', schedule: '', note: '', image_url: null }]);
  const [coachList, setCoachList] = useState<Coach[]>(
    coaches.length ? coaches : [{ name: '', belt: '', bio: '', photo_url: null }]
  );
  const [steps, setSteps] = useState<string>(registration.steps.join('\n'));
  const [contactLink, setContactLink] = useState(registration.contact_link || '');
  const [mapAddress, setMapAddress] = useState(registration.map_address || '');

  function act(label: string, fn: () => Promise<any>) {
    start(async () => {
      setError(''); setSaved('');
      try { await fn(); setSaved(label + ' đã lưu.'); }
      catch (e: any) { setError(e.message); }
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-extrabold text-lg">Chỉnh sửa nội dung trang web</h1>
      {error && <p className="text-sm text-danger font-semibold">{error}</p>}
      {saved && !error && <p className="text-sm text-good font-semibold">{saved}</p>}

      <section className="card flex flex-col gap-3">
        <h2 className="font-bold">Thương hiệu (logo &amp; tên hiển thị trên cùng)</h2>
        <PhotoField label="Logo (thay cho chữ 空手)" url={brandState.logo_url} onUpload={(url) => setBrandState((b) => ({ ...b, logo_url: url }))} />
        <div className="grid sm:grid-cols-2 gap-3">
          <label className="field text-xs">Tên hiển thị
            <input value={brandState.name || ''} onChange={(e) => setBrandState({ ...brandState, name: e.target.value })} placeholder="Tsuchiyama Karate" />
          </label>
          <label className="field text-xs">Dòng phụ đề nhỏ
            <input value={brandState.tagline || ''} onChange={(e) => setBrandState({ ...brandState, tagline: e.target.value })} placeholder="Võ đường & câu lạc bộ" />
          </label>
        </div>
        <button className="btn btn-primary w-fit" disabled={pending} onClick={() => act('Thương hiệu', () => saveContent('brand', brandState))}>Lưu Thương hiệu</button>
      </section>

      <section className="card flex flex-col gap-3">
        <h2 className="font-bold">Sắp xếp bố cục Trang chủ</h2>
        <p className="text-xs text-ink/50 -mt-1">Kéo ☰ để đổi thứ tự hiển thị các khối, bấm 👁/🚫 để ẩn/hiện một khối. Lưu tự động.</p>
        <DragList
          items={HOME_BLOCKS.filter((b) => homeOrder.includes(b.id)).sort((a, b) => homeOrder.indexOf(a.id) - homeOrder.indexOf(b.id))}
          hidden={homeHidden}
          onReorder={updateHomeOrder}
          onToggleHidden={toggleHomeHidden}
        />
      </section>

      <section className="card flex flex-col gap-3">
        <h2 className="font-bold">Trang chủ — Ảnh bìa (Hero)</h2>
        <div className="grid sm:grid-cols-2 gap-3">
          <label className="field text-xs">Dòng nhỏ phía trên tiêu đề
            <input value={homeState.hero_eyebrow || ''} onChange={(e) => setHomeState({ ...homeState, hero_eyebrow: e.target.value })} />
          </label>
          <label className="field text-xs">Tiêu đề lớn
            <input value={homeState.hero_title || ''} onChange={(e) => setHomeState({ ...homeState, hero_title: e.target.value })} />
          </label>
        </div>
        <PhotoField label="Ảnh nền bìa" url={homeState.hero_image} onUpload={(url) => setHomeState((h) => ({ ...h, hero_image: url }))} />
        <PhotoField label="Ảnh toàn đội (dưới ảnh bìa)" url={homeState.group_photo} onUpload={(url) => setHomeState((h) => ({ ...h, group_photo: url }))} />

        <h3 className="font-bold text-sm mt-2">Đoạn giới thiệu ngắn</h3>
        <label className="field text-xs">Tiêu đề
          <input value={homeState.intro_heading || ''} onChange={(e) => setHomeState({ ...homeState, intro_heading: e.target.value })} />
        </label>
        <label className="field text-xs">Nội dung
          <textarea rows={4} value={homeState.intro_body || ''} onChange={(e) => setHomeState({ ...homeState, intro_body: e.target.value })} />
        </label>
        <label className="field text-xs">Chữ trên nút kêu gọi hành động
          <input value={homeState.intro_cta_text || ''} onChange={(e) => setHomeState({ ...homeState, intro_cta_text: e.target.value })} />
        </label>

        <PhotoField label="Ảnh buổi tập (giữa trang)" url={homeState.training_photo} onUpload={(url) => setHomeState((h) => ({ ...h, training_photo: url }))} />

        <h3 className="font-bold text-sm mt-2">Khối kêu gọi hành động thứ 2</h3>
        <label className="field text-xs">Tiêu đề
          <input value={homeState.cta2_heading || ''} onChange={(e) => setHomeState({ ...homeState, cta2_heading: e.target.value })} />
        </label>
        <label className="field text-xs">Nội dung
          <textarea rows={3} value={homeState.cta2_body || ''} onChange={(e) => setHomeState({ ...homeState, cta2_body: e.target.value })} />
        </label>
        <label className="field text-xs">Chữ trên nút
          <input value={homeState.cta2_button_text || ''} onChange={(e) => setHomeState({ ...homeState, cta2_button_text: e.target.value })} />
        </label>

        <h3 className="font-bold text-sm mt-2">Khối kết nối (cuối trang)</h3>
        <label className="field text-xs">Tiêu đề
          <input value={homeState.connect_heading || ''} onChange={(e) => setHomeState({ ...homeState, connect_heading: e.target.value })} />
        </label>
        <label className="field text-xs">Chữ trên nút
          <input value={homeState.connect_button_text || ''} onChange={(e) => setHomeState({ ...homeState, connect_button_text: e.target.value })} />
        </label>

        <button className="btn btn-primary w-fit" disabled={pending} onClick={() => act('Trang chủ', () => saveContent('home', homeState))}>Lưu Trang chủ</button>
      </section>

      <section className="card flex flex-col gap-3">
        <h2 className="font-bold">Sắp xếp bố cục trang Giới thiệu</h2>
        <p className="text-xs text-ink/50 -mt-1">Kéo ☰ để đổi thứ tự hiển thị các khối, bấm 👁/🚫 để ẩn/hiện một khối. Lưu tự động. (Đội ngũ HLV đang mặc định ẩn ở đây vì đã có ở trang chủ.)</p>
        <DragList
          items={ABOUT_BLOCKS.filter((b) => aboutOrder.includes(b.id)).sort((a, b) => aboutOrder.indexOf(a.id) - aboutOrder.indexOf(b.id))}
          hidden={aboutHidden}
          onReorder={updateAboutOrder}
          onToggleHidden={toggleAboutHidden}
        />
      </section>

      <section className="card flex flex-col gap-2">
        <h2 className="font-bold">Giới thiệu võ đường (trang Giới thiệu)</h2>
        <label className="field">Tiêu đề<input value={intro.title} onChange={(e) => setIntro({ ...intro, title: e.target.value })} /></label>
        <label className="field">Nội dung<textarea rows={4} value={intro.body} onChange={(e) => setIntro({ ...intro, body: e.target.value })} /></label>
        <button className="btn btn-primary w-fit" disabled={pending} onClick={() => act('Giới thiệu võ đường', () => saveContent('dojo_intro', intro))}>Lưu</button>
      </section>

      <section className="card flex flex-col gap-3">
        <h2 className="font-bold">Các câu lạc bộ</h2>
        {clubList.map((c, i) => (
          <div key={i} className="flex flex-col gap-2 border-b pb-3 last:border-0">
            <div className="flex items-center gap-2">
              <div className="w-16 h-16 rounded-lg bg-black/5 flex items-center justify-center overflow-hidden flex-none">
                {c.image_url ? <img src={c.image_url} alt="" className="w-full h-full object-cover" /> : '🏫'}
              </div>
              <input type="file" accept="image/*" className="text-xs" onChange={async (e) => {
                const f = e.target.files?.[0]; if (!f) return;
                const fd = new FormData(); fd.set('photo', f);
                act('Ảnh CLB', async () => {
                  const url = await uploadContentPhoto(fd);
                  setClubList((cur) => cur.map((x, j) => j === i ? { ...x, image_url: url } : x));
                });
              }} />
            </div>
            <div className="grid sm:grid-cols-4 gap-2 items-end">
              <label className="field text-xs">Tên CLB<input value={c.name} onChange={(e) => setClubList(clubList.map((x, j) => j === i ? { ...x, name: e.target.value } : x))} /></label>
              <label className="field text-xs">Địa chỉ<input value={c.address} onChange={(e) => setClubList(clubList.map((x, j) => j === i ? { ...x, address: e.target.value } : x))} /></label>
              <label className="field text-xs">Lịch tập<input value={c.schedule} onChange={(e) => setClubList(clubList.map((x, j) => j === i ? { ...x, schedule: e.target.value } : x))} /></label>
              <button className="btn btn-sm btn-danger" onClick={() => setClubList(clubList.filter((_, j) => j !== i))}>Xoá</button>
            </div>
            <label className="field text-xs">
              Nội dung chi tiết (học phí, quy định, lưu ý…)
              <textarea
                rows={4}
                value={c.note || ''}
                onChange={(e) => setClubList(clubList.map((x, j) => j === i ? { ...x, note: e.target.value } : x))}
              />
            </label>
          </div>
        ))}
        <div className="flex gap-2">
          <button className="btn btn-sm" onClick={() => setClubList([...clubList, { name: '', address: '', schedule: '', note: '', image_url: null }])}>+ Thêm CLB</button>
          <button className="btn btn-primary" disabled={pending} onClick={() => act('Danh sách CLB', () => saveContent('clubs', clubList.filter((c) => c.name.trim())))}>Lưu</button>
        </div>
      </section>

      <section className="card flex flex-col gap-3">
        <h2 className="font-bold">Đội ngũ HLV</h2>
        <p className="text-xs text-ink/50 -mt-1">
          Hiển thị ở Trang chủ và (nếu bật) trang Giới thiệu — dùng mục &quot;Sắp xếp bố cục&quot; phía trên mỗi trang để ẩn/hiện.
        </p>
        {coachList.map((c, i) => (
          <div key={i} className="grid sm:grid-cols-6 gap-2 items-end border-b pb-3 last:border-0">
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
            <label className="field text-xs">Chức danh / cấp đai<input value={c.belt} onChange={(e) => setCoachList(coachList.map((x, j) => j === i ? { ...x, belt: e.target.value } : x))} /></label>
            <label className="field text-xs">Giới thiệu<input value={c.bio} onChange={(e) => setCoachList(coachList.map((x, j) => j === i ? { ...x, bio: e.target.value } : x))} /></label>
            <label className="field text-xs">Facebook<input value={c.facebook || ''} onChange={(e) => setCoachList(coachList.map((x, j) => j === i ? { ...x, facebook: e.target.value } : x))} /></label>
            <button className="btn btn-sm btn-danger" onClick={() => setCoachList(coachList.filter((_, j) => j !== i))}>Xoá</button>
            <label className="field text-xs">TikTok<input value={c.tiktok || ''} onChange={(e) => setCoachList(coachList.map((x, j) => j === i ? { ...x, tiktok: e.target.value } : x))} /></label>
            <label className="field text-xs">Số điện thoại<input value={c.phone || ''} onChange={(e) => setCoachList(coachList.map((x, j) => j === i ? { ...x, phone: e.target.value } : x))} /></label>
            <label className="field text-xs sm:col-span-2">Email<input value={c.email || ''} onChange={(e) => setCoachList(coachList.map((x, j) => j === i ? { ...x, email: e.target.value } : x))} /></label>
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
        <label className="field text-xs">
          Link nút &quot;Liên hệ ngay&quot; (bước 1 — ví dụ link Facebook)
          <input value={contactLink} onChange={(e) => setContactLink(e.target.value)} placeholder="https://www.facebook.com/..." />
        </label>
        <label className="field text-xs">
          Địa chỉ cho nút &quot;Xem bản đồ chỉ đường&quot; (bước 2)
          <input value={mapAddress} onChange={(e) => setMapAddress(e.target.value)} placeholder="Địa chỉ phòng tập" />
        </label>
        <p className="text-xs text-ink/50 -mt-1">
          Bước 3 sẽ tự động có nút đưa thẳng đến hộp đăng ký (Họ tên, SĐT, email) ở cuối trang Giới thiệu.
        </p>
        <button className="btn btn-primary w-fit" disabled={pending} onClick={() => act('Các bước đăng ký', () => saveContent('registration', {
          steps: steps.split('\n').map((s) => s.trim()).filter(Boolean),
          contact_link: contactLink.trim(),
          map_address: mapAddress.trim(),
        }))}>Lưu</button>
      </section>
    </div>
  );
}
