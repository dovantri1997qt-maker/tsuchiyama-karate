import { createClient } from '@/lib/supabase/server';
import type { Member } from '@/lib/types';
import { ageFrom, fmtDateVN, nextBirthday } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function BirthdaysPage() {
  const supabase = createClient();
  const { data } = await supabase.from('members').select('*').neq('status', 'Đã nghỉ');
  const members = (data as Member[]) || [];

  const list = members
    .map((m) => ({ m, nb: nextBirthday(m.dob) }))
    .filter((x) => x.nb)
    .sort((a, b) => a.nb!.days - b.nb!.days);

  const tier = (days: number) => (days <= 7 ? 'bg-dangerBg border-danger/30' : days <= 30 ? 'bg-warnBg border-warn/30' : 'bg-white border-black/10');

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-extrabold text-lg">🎂 Sinh nhật thành viên</h1>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {list.map(({ m, nb }) => (
          <div key={m.id} className={`card border ${tier(nb!.days)} flex items-center gap-3`}>
            <div className="w-14 h-14 rounded-full bg-black/5 flex-none flex items-center justify-center overflow-hidden text-lg font-bold">
              {m.photo_url ? <img src={m.photo_url} alt="" className="w-full h-full object-cover" /> : (m.name[0] || '?')}
            </div>
            <div>
              <div className="font-bold">{m.name}</div>
              <div className="text-xs text-ink/60">{fmtDateVN(m.dob)} · tuổi hiện tại {ageFrom(m.dob)}</div>
              <div className="text-xs font-semibold mt-0.5">
                {nb!.days === 0 ? '🎉 Hôm nay! ' : `Còn ${nb!.days} ngày · `}tròn {nb!.turningAge} tuổi
              </div>
            </div>
          </div>
        ))}
        {!list.length && <p className="text-ink/50">Chưa có dữ liệu ngày sinh.</p>}
      </div>
    </div>
  );
}
