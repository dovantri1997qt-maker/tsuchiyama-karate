-- ============================================================================
-- Tsuchiyama Karate — schema cơ sở dữ liệu (Supabase / PostgreSQL)
-- Dán toàn bộ file này vào Supabase Dashboard → SQL Editor → chạy (Run).
-- An toàn để chạy lại nhiều lần (dùng IF NOT EXISTS / OR REPLACE ở các chỗ cần).
-- ============================================================================

create extension if not exists pgcrypto;

-- Vai trò người dùng. 'admin' và 'coach' (HLV) được sửa quỹ; 'member' chỉ xem.
do $$ begin
  create type user_role as enum ('admin', 'coach', 'member');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------- members
create table if not exists members (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  dob date,
  gender text,
  parent text,
  phone text,
  belt text default 'Trắng',
  join_date date,
  status text not null default 'Đang tập',
  note text,
  photo_url text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- profiles
-- Một hàng cho mỗi tài khoản đăng nhập (auth.users), gắn vai trò + (tuỳ chọn) 1 thành viên.
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text,
  role user_role not null default 'member',
  member_id uuid references members(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists idx_profiles_member_id on profiles(member_id);

-- Hàm kiểm tra vai trò, dùng trong các luật RLS bên dưới (security definer để đọc được bảng profiles).
create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role from profiles where id = auth.uid()) in ('admin','coach'), false)
$$;

create or replace function public.is_signed_in_user() returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from profiles where id = auth.uid())
$$;

-- Tự tạo 1 hồ sơ (role mặc định 'member') khi có tài khoản đăng nhập mới được tạo.
-- Lưu ý: nên tắt "Enable sign ups" trong Supabase Auth để chỉ admin mới tạo được tài khoản (xem README).
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, role) values (new.id, new.email, 'member')
  on conflict (id) do nothing;
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- handle_new_user() chỉ chạy qua trigger ở trên — không cần (và không nên) gọi được
-- trực tiếp qua REST API (/rest/v1/rpc/handle_new_user).
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- ---------------------------------------------------------------- dues (quỹ hàng tháng)
create table if not exists dues (
  id uuid primary key default gen_random_uuid(),
  year int not null,
  member_id uuid not null references members(id) on delete cascade,
  month int not null check (month between 1 and 12),
  status text not null check (status in ('O','X')),
  unique (year, member_id, month)
);
create index if not exists idx_dues_member_id on dues(member_id);

-- ---------------------------------------------------------------- expenses / income
create table if not exists expenses (
  id uuid primary key default gen_random_uuid(),
  year int not null,
  content text not null,
  person text,
  happened_on date,
  amount numeric not null default 0,
  note text,
  created_at timestamptz not null default now()
);

create table if not exists income (
  id uuid primary key default gen_random_uuid(),
  year int not null,
  content text not null,
  person text,
  happened_on date,
  amount numeric not null default 0,
  note text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- practice (lịch tập)
create table if not exists practice (
  id uuid primary key default gen_random_uuid(),
  happened_on date not null,
  time_range text,
  room text,
  note text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- posts (trang chủ: ảnh / hoạt động)
create table if not exists posts (
  id uuid primary key default gen_random_uuid(),
  title text,
  body text,
  image_url text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- site_content (trang giới thiệu, công khai)
create table if not exists site_content (
  key text primary key,
  value jsonb not null
);

-- ---------------------------------------------------------------- settings (đơn giá quỹ, danh sách năm)
create table if not exists settings (
  key text primary key,
  value jsonb not null
);

-- ============================================================================
-- RLS: bật và thiết lập luật cho từng bảng
-- ============================================================================
alter table members   enable row level security;
alter table profiles  enable row level security;
alter table dues      enable row level security;
alter table expenses  enable row level security;
alter table income    enable row level security;
alter table practice  enable row level security;
alter table posts     enable row level security;
alter table site_content enable row level security;
alter table settings  enable row level security;

-- Mỗi bảng: 1 luật SELECT, cộng 3 luật ghi riêng (insert/update/delete thay vì "for all")
-- để tránh 2 policy permissive cùng áp dụng cho hành động SELECT (tối ưu hiệu năng).
do $$
declare t text;
begin
  foreach t in array array['members','dues','expenses','income','practice'] loop
    execute format('drop policy if exists %I_select on public.%I', t, t);
    execute format('create policy %I_select on public.%I for select using (is_signed_in_user())', t, t);
    execute format('drop policy if exists %I_write on public.%I', t, t);
    execute format('drop policy if exists %I_insert on public.%I', t, t);
    execute format('create policy %I_insert on public.%I for insert with check (is_staff())', t, t);
    execute format('drop policy if exists %I_update on public.%I', t, t);
    execute format('create policy %I_update on public.%I for update using (is_staff()) with check (is_staff())', t, t);
    execute format('drop policy if exists %I_delete on public.%I', t, t);
    execute format('create policy %I_delete on public.%I for delete using (is_staff())', t, t);
  end loop;
end $$;

drop policy if exists profiles_select on profiles;
create policy profiles_select on profiles for select using ((select auth.uid()) = id or is_staff());
-- Không có luật insert/update/delete cho người dùng thường: chỉ server (service role, bỏ qua RLS)
-- được tạo/sửa tài khoản, qua trang Quản trị → Tài khoản.

-- posts & site_content: công khai cho TẤT CẢ mọi người xem (kể cả chưa đăng nhập), chỉ staff được sửa.
drop policy if exists posts_public_select on posts;
create policy posts_public_select on posts for select using (true);
drop policy if exists posts_staff_write on posts;
drop policy if exists posts_staff_insert on posts;
create policy posts_staff_insert on posts for insert with check (is_staff());
drop policy if exists posts_staff_update on posts;
create policy posts_staff_update on posts for update using (is_staff()) with check (is_staff());
drop policy if exists posts_staff_delete on posts;
create policy posts_staff_delete on posts for delete using (is_staff());

drop policy if exists site_content_public_select on site_content;
create policy site_content_public_select on site_content for select using (true);
drop policy if exists site_content_staff_write on site_content;
drop policy if exists site_content_staff_insert on site_content;
create policy site_content_staff_insert on site_content for insert with check (is_staff());
drop policy if exists site_content_staff_update on site_content;
create policy site_content_staff_update on site_content for update using (is_staff()) with check (is_staff());
drop policy if exists site_content_staff_delete on site_content;
create policy site_content_staff_delete on site_content for delete using (is_staff());

drop policy if exists settings_select on settings;
create policy settings_select on settings for select using (is_signed_in_user());
drop policy if exists settings_write on settings;
drop policy if exists settings_insert on settings;
create policy settings_insert on settings for insert with check (is_staff());
drop policy if exists settings_update on settings;
create policy settings_update on settings for update using (is_staff()) with check (is_staff());
drop policy if exists settings_delete on settings;
create policy settings_delete on settings for delete using (is_staff());

-- ============================================================================
-- Storage: bucket công khai để chứa ảnh thành viên & ảnh hoạt động
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do nothing;

drop policy if exists media_public_read on storage.objects;
create policy media_public_read on storage.objects for select using (bucket_id = 'media');

drop policy if exists media_staff_insert on storage.objects;
create policy media_staff_insert on storage.objects for insert with check (bucket_id = 'media' and is_staff());

drop policy if exists media_staff_update on storage.objects;
create policy media_staff_update on storage.objects for update using (bucket_id = 'media' and is_staff());

drop policy if exists media_staff_delete on storage.objects;
create policy media_staff_delete on storage.objects for delete using (bucket_id = 'media' and is_staff());

-- ============================================================================
-- Dữ liệu khởi tạo (chạy 1 lần, an toàn chạy lại)
-- ============================================================================
insert into settings (key, value) values
  ('pricePerMonth', '2500'::jsonb),
  ('years', '[2026,2027]'::jsonb)
on conflict (key) do nothing;

insert into site_content (key, value) values
  ('dojo_intro', '{"title":"Giới thiệu võ đường Tsuchiyama Karate","body":"Nội dung mẫu — nhờ admin vào trang Quản trị để sửa lại giới thiệu thật về võ đường."}'::jsonb),
  ('clubs', '[{"name":"CLB mẫu 1","address":"(chưa cập nhật)","schedule":"(chưa cập nhật)"}]'::jsonb),
  ('coaches', '[{"name":"HLV mẫu","belt":"Huyền đai","bio":"(chưa cập nhật)","photo_url":null}]'::jsonb),
  ('registration', '{"steps":["Liên hệ võ đường qua số điện thoại hoặc trang này","Điền thông tin đăng ký","Tham gia buổi tập thử","Hoàn tất thủ tục và đóng quỹ tháng đầu"]}'::jsonb)
on conflict (key) do nothing;

-- ============================================================================
-- Hồ sơ công khai (view): người chưa đăng nhập xem được trang Hồ sơ, nhưng CHỈ
-- các cột cơ bản dưới đây — KHÔNG có phụ huynh, số điện thoại, ghi chú, và
-- hoàn toàn không liên quan tới bảng dues/expenses/income (quỹ vẫn chỉ người
-- đã đăng nhập mới xem được, do RLS của các bảng đó vẫn yêu cầu is_signed_in_user()).
create or replace view public.members_public
  with (security_invoker = false) as
  select id, code, name, dob, gender, belt, join_date, status, photo_url
  from public.members;

grant select on public.members_public to anon, authenticated;

comment on view public.members_public is
  'Cố ý dùng SECURITY DEFINER (owner bỏ qua RLS của members) để chỉ lộ ra các cột an toàn, công khai liệt kê trong view — không có cột nhạy cảm (phụ huynh, điện thoại, ghi chú). Supabase linter báo "Security Definer View" ở mức ERROR cho view này — đây là thiết kế có chủ đích, không phải lỗi, có thể bỏ qua cảnh báo này.';

-- ============================================================================
-- GRANT quyền SQL cơ bản cho các vai trò anon/authenticated.
-- Bắt buộc phải có bước này khi tạo bảng bằng migration SQL thuần (không qua
-- Table Editor của Supabase, vốn tự động thêm GRANT) — thiếu GRANT sẽ khiến
-- PostgREST trả lỗi "permission denied for table ..." ở TẦNG QUYỀN SQL, xảy ra
-- TRƯỚC CẢ KHI RLS được xét tới, dù các policy RLS đã viết đúng.
grant select, insert, update, delete on table public.profiles to authenticated;
grant select, insert, update, delete on table public.members to authenticated;
grant select, insert, update, delete on table public.dues to authenticated;
grant select, insert, update, delete on table public.expenses to authenticated;
grant select, insert, update, delete on table public.income to authenticated;
grant select, insert, update, delete on table public.practice to authenticated;
grant select, insert, update, delete on table public.posts to authenticated;
grant select, insert, update, delete on table public.site_content to authenticated;
grant select, insert, update, delete on table public.settings to authenticated;

grant select on table public.posts to anon;
grant select on table public.site_content to anon;
grant select on table public.settings to anon;

-- ============================================================================
-- XONG. Tiếp theo: tạo tài khoản ADMIN đầu tiên bằng tay (xem README mục 4),
-- rồi vào Supabase → Table editor → profiles, sửa role của tài khoản đó thành 'admin'.
-- ============================================================================
