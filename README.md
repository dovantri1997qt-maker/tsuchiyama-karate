# Website Tsuchiyama Karate

Website quản lý quỹ, thành viên, lịch tập, và giới thiệu võ đường — đăng nhập thật bằng email + mật khẩu, phân quyền rõ ràng (Admin / HLV / Thành viên / Khách).

## Phân quyền

| | Trang chủ, Giới thiệu | Hồ sơ (xem, giới hạn cơ bản) | Thành viên, Sinh nhật, Lịch tập (xem đầy đủ) | Quỹ (xem) | Sửa Quỹ / Thành viên / Lịch tập / Nội dung | Quản lý tài khoản |
|---|---|---|---|---|---|---|
| **Khách (chưa đăng nhập)** | ✅ | ✅ (chỉ mã số, ảnh, tuổi, giới tính, cấp đai, ngày tham gia, trạng thái) | ❌ | ❌ | ❌ | ❌ |
| **Thành viên (member)** | ✅ | ✅ (đầy đủ) | ✅ | ✅ | ❌ | ❌ |
| **HLV (coach)** | ✅ | ✅ (đầy đủ) | ✅ | ✅ | ✅ | ❌ |
| **Admin** | ✅ | ✅ (đầy đủ) | ✅ | ✅ | ✅ | ✅ |

Việc phân quyền được kiểm tra ở **2 lớp độc lập**: luật RLS (Row Level Security) ngay trong database, và kiểm tra lại vai trò trong mỗi Server Action — kể cả khi có lỗi ở giao diện, dữ liệu vẫn được bảo vệ.

## Công nghệ & chi phí: **0 đồng**

- **Next.js** (giao diện + logic, chạy miễn phí trên **Vercel** — gói Hobby free, đủ dùng cho 1 website câu lạc bộ)
- **Supabase** (database Postgres + đăng nhập thật bằng email/mật khẩu + lưu ảnh — gói Free, đủ dùng)
- Địa chỉ web: dùng miễn phí dạng `ten-ban-chon.vercel.app` (xem bước 3) — **không bắt buộc phải mua tên miền riêng.**

⚠️ Lưu ý gói Free của Supabase: nếu project **không có ai truy cập trong 7 ngày liên tục**, Supabase sẽ tự tạm ngưng (pause) project để tiết kiệm tài nguyên. Chỉ cần vào https://supabase.com/dashboard, bấm **Restore project** là web hoạt động lại bình thường sau khoảng 1–2 phút (dữ liệu không mất). Nếu club dùng web thường xuyên (hàng tuần) thì hầu như không bao giờ gặp tình trạng này.

---

## 1. Tạo project Supabase (database + đăng nhập)

> ✅ Nếu Claude đã kết nối trực tiếp với tài khoản Supabase của bạn và báo đã tạo project + chạy xong `schema.sql` giúp bạn rồi, thì **bỏ qua bước 1–4 bên dưới**, chỉ cần làm phần **"Tắt đăng ký công khai"** và **"Tạo tài khoản Admin đầu tiên"** ở cuối mục này, rồi lấy 3 giá trị API ở bước 5.
>
> Lưu ý: mục **Advisors** trong Supabase Dashboard có thể báo vài cảnh báo (`Security Definer View` trên view `members_public`, và `is_staff`/`is_signed_in_user` gọi được qua RPC) — đây là **thiết kế có chủ ý** (đã ghi chú ngay trong `schema.sql`), không phải lỗi cần sửa.

1. Vào https://supabase.com → **Sign up** (miễn phí) → **New project**.
2. Đặt tên project (ví dụ `tsuchiyama-karate`), chọn mật khẩu database mạnh (lưu lại), chọn region gần Nhật/VN nhất (ví dụ Singapore).
3. Đợi project khởi tạo xong (~2 phút).
4. Vào mục **SQL Editor** (menu bên trái) → **New query** → mở file `supabase/schema.sql` trong project này, copy **toàn bộ nội dung**, dán vào, bấm **Run**.
   - Chạy xong không báo lỗi là thành công. An toàn để chạy lại nếu cần.
5. Vào **Project Settings → API**. Lấy 3 giá trị sau (dùng ở bước 3):
   - `Project URL` → đây là `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` key → đây là `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key (bấm **Reveal**) → đây là `SUPABASE_SERVICE_ROLE_KEY`
   - ⚠️ **`service_role` là chìa khoá toàn quyền — tuyệt đối không chia sẻ, không dán vào chỗ công khai.** Chỉ dán vào ô biến môi trường ở Vercel (bước 3).

### Tắt đăng ký công khai (quan trọng)

Vào **Authentication → Providers → Email** (hoặc **Authentication → Settings**), tìm mục **"Allow new users to sign up"** (Enable sign ups) và **tắt** nó đi.
→ Lý do: chỉ Admin được tạo tài khoản mới (qua trang **Quản trị → Tài khoản** trong web), không ai tự đăng ký được.

### Tạo tài khoản Admin đầu tiên

Vì lúc này web chưa có tài khoản admin nào để tự tạo tài khoản khác, hãy tạo thủ công 1 lần:

1. Vào **Authentication → Users → Add user → Create new user**. Nhập email + mật khẩu của bạn (admin).
2. Vào **Table Editor → `profiles`**, tìm dòng có email vừa tạo, sửa cột `role` từ `member` thành `admin`, lưu lại.
3. Từ giờ đăng nhập bằng tài khoản này trên web, vào **Quản trị → Tài khoản** để tạo tài khoản cho các thành viên/HLV khác.

---

## 2. Đẩy code lên GitHub

1. Tạo tài khoản GitHub (nếu chưa có) tại https://github.com.
2. Tạo 1 repository mới (ví dụ `tsuchiyama-karate-web`), để **Private** cho an toàn.
3. Trong thư mục project này trên máy bạn, chạy:
   ```bash
   git init
   git add .
   git commit -m "Website Tsuchiyama Karate"
   git branch -M main
   git remote add origin https://github.com/<tên-bạn>/tsuchiyama-karate-web.git
   git push -u origin main
   ```
   (`.env.local` sẽ KHÔNG được đẩy lên nhờ `.gitignore` — an toàn.)

---

## 3. Deploy lên Vercel

1. Vào https://vercel.com → **Sign up** bằng tài khoản GitHub (miễn phí).
2. **Add New → Project** → chọn repository `tsuchiyama-karate-web` vừa đẩy lên.
3. Ở bước cấu hình, mở **Environment Variables**, thêm đúng 3 biến (lấy từ bước 1):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
4. Bấm **Deploy**. Đợi 1–2 phút, Vercel sẽ cho 1 link dạng `https://tsuchiyama-karate-web.vercel.app` — web đã chạy thật, có thể đăng nhập ngay, **miễn phí 100%, không cần mua gì thêm.**

### Đổi tên địa chỉ `...vercel.app` (miễn phí, không cần mua domain)

Vào project trên Vercel → **Settings → Domains** → xoá tên mặc định, gõ tên bạn muốn, ví dụ `tsuchiyama-karate.vercel.app` → **Add**. Chỉ cần tên đó chưa ai dùng là được, không tốn phí, có HTTPS sẵn. Đây là cách rẻ nhất (0 đồng) để công khai web.

---

## 4. (Tuỳ chọn, không bắt buộc) Gắn tên miền riêng có phí sau này

Bước này **không cần làm** nếu dùng địa chỉ `...vercel.app` miễn phí ở bước 3 — web vẫn chạy đầy đủ chức năng, chỉ khác tên gọi. Chỉ làm bước này nếu sau này bạn muốn 1 tên miền riêng, gọn hơn (ví dụ `tsuchiyamakarate.com`), và sẵn sàng trả phí (rẻ nhất thường vài chục nghìn – vài trăm nghìn/năm tuỳ đuôi `.com`/`.net`/`.vn`…).

1. Mua tên miền ở một nhà cung cấp bất kỳ (Namecheap, GoDaddy, Mắt Bão, PA Vietnam, Tenten…).
2. Trong Vercel: vào project → **Settings → Domains** → nhập tên miền của bạn → **Add**.
3. Vercel sẽ cho bạn 1–2 dòng DNS cần khai báo (thường là 1 bản ghi `A` và/hoặc `CNAME`).
4. Vào trang quản lý tên miền (nơi bạn mua) → mục **DNS** → thêm đúng các dòng Vercel yêu cầu.
5. Đợi 10 phút – vài giờ để DNS cập nhật. Vercel sẽ tự cấp HTTPS miễn phí.

---

## 5. Sau khi lên web

- Vào **Quản trị → Tài khoản** (đăng nhập bằng tài khoản admin) để tạo tài khoản cho từng thành viên/HLV.
- Vào **Quản trị → Nội dung** để sửa phần Giới thiệu (hiện đang là **nội dung mẫu** — cần thay bằng thông tin thật: giới thiệu võ đường, danh sách CLB, đội ngũ HLV, các bước đăng ký).
- Dữ liệu thành viên/quỹ/lịch tập có thể nhập trực tiếp trên web qua các trang Thành viên / Quỹ / Lịch tập (không cần nhập lại từ Excel — nếu muốn chuyển dữ liệu cũ từ file Excel/app Claude đã làm trước đó, có thể nhờ hỗ trợ nhập liệu riêng).

## Chạy thử trên máy tính (tuỳ chọn, cho người biết lập trình)

```bash
npm install
cp .env.example .env.local   # rồi điền 3 giá trị Supabase vào
npm run dev
```
Mở http://localhost:3000.
