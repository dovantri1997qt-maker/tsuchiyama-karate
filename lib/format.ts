// Bỏ dấu tiếng Việt + viết thường, dùng để tìm kiếm không phân biệt có dấu/không dấu.
export function normalizeSearch(s: string | null | undefined): string {
  return (s || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .toLowerCase();
}

export function youtubeId(url: string): string | null {
  const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{6,})/);
  return m ? m[1] : null;
}

export function fmtYen(n: number | null | undefined): string {
  return '¥' + Math.round(n || 0).toLocaleString('en-US');
}

export function fmtDateVN(iso: string | null | undefined): string {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

const WD = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
export function weekdayOf(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso + 'T00:00:00');
  return WD[d.getDay()];
}

export function todayISO(): string {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}

export function ageFrom(dobISO: string | null | undefined): number | null {
  if (!dobISO) return null;
  const d = new Date(dobISO + 'T00:00:00');
  const t = new Date();
  let age = t.getFullYear() - d.getFullYear();
  if (t.getMonth() < d.getMonth() || (t.getMonth() === d.getMonth() && t.getDate() < d.getDate())) age--;
  return age;
}

export function nextBirthday(dobISO: string | null | undefined): { date: Date; days: number; turningAge: number } | null {
  if (!dobISO) return null;
  const d = new Date(dobISO + 'T00:00:00');
  const t = new Date();
  t.setHours(0, 0, 0, 0);
  let next = new Date(t.getFullYear(), d.getMonth(), d.getDate());
  if (next < t) next = new Date(t.getFullYear() + 1, d.getMonth(), d.getDate());
  const days = Math.round((next.getTime() - t.getTime()) / 86400000);
  return { date: next, days, turningAge: next.getFullYear() - d.getFullYear() };
}
