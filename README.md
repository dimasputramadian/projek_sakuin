# sakuin. — Personal Finance Tracker

> **Kenali uangmu. Atur hidupmu.**

**sakuin.** adalah aplikasi pencatat keuangan pribadi berbasis web yang dirancang khusus untuk mahasiswa dan anak muda Indonesia. Dibangun dengan gaya editorial minimalis retro-modern yang hangat, jujur, dan ringan.

---

## Fitur Utama

- **Landing Page & Autentikasi Lengkap**: Daftar, masuk, keluar, lupa kata sandi, reset kata sandi, dan proteksi rute berbasis Supabase Auth.
- **Admin Foundation (V1.1)**: Role `admin`/`member`, dashboard admin berisi statistik pengguna dan grafik pertumbuhan, daftar pengguna dengan pencarian/filter/pagination, serta detail identitas dasar pengguna. Admin tidak dapat membuka data keuangan pribadi pengguna lain.
- **Masukan Member & Analitik Admin (V1.2)**:
  - Halaman **Masukan** untuk member: rating 1–5 bintang, kategori Saran Fitur/Laporan Bug/UI-UX/Lainnya, pesan maksimal 1000 karakter, serta riwayat masukan beserta status penanganannya.
  - Halaman admin **Masukan** dengan statistik rating, distribusi bintang, pencarian, filter kategori/rating/status, pagination, detail, catatan internal admin, dan status `pending`/`reviewed`/`in_progress`/`resolved`.
  - Halaman admin **Analitik**: total page view, perkiraan pengunjung unik, user aktif, proporsi tamu vs member, grafik harian/bulanan, halaman populer, dan daftar user terakhir aktif.
  - Pelacakan SPA hanya untuk path halaman publik/member yang diizinkan. Tidak menyimpan isi transaksi, saldo, query string, alamat IP, user agent, atau fingerprint perangkat; area admin, autentikasi, dan API tidak dilacak. Penjelasan privasi tersedia di Pengaturan dan footer landing.
- **Smart Budgeting (V1.3)**:
  - Halaman **Anggaran** (`/anggaran`) dengan navigasi desktop/mobile.
  - Buat, edit, dan hapus anggaran bulanan berdasarkan kategori pengeluaran.
  - Filter bulan dan tahun; default bulan berjalan Asia/Jakarta.
  - Satu kategori hanya boleh memiliki satu anggaran pada bulan yang sama.
  - Penggunaan dihitung otomatis dari transaksi pengeluaran; pemasukan dan transfer tidak dihitung; perubahan transaksi langsung tercermin.
  - Total anggaran, terpakai, sisa, progress bar, dan status **aman** (<80%), **hampir habis** (80–99%), **habis** (100%), **overbudget** (>100%). Pengeluaran melebihi anggaran tetap diizinkan.
  - Pengeluaran tanpa anggaran dipisahkan dari kategori yang dianggarkan.
  - Ringkasan anggaran bulan terpilih + kategori hampir habis/overbudget + tombol menuju Anggaran pada dashboard.
  - Tabel `public.budgets` owner-only dengan RLS; **tidak ada policy admin**; migration baru `0004_smart_budgeting.sql`; tetap menghormati **hide balances**.
  - Tidak ada recurring transactions pada versi ini.
- **Dashboard Ringkas & Jujur**:
  - Total saldo seluruh dompet.
  - Saldo yang tersedia untuk dibelanjakan (total dompet dikurangi alokasi target tabungan).
  - Pemasukan, pengeluaran, dan jumlah uang yang ditabung pada bulan terpilih.
  - Grafik arus kas mingguan & rincian pengeluaran per kategori.
  - Progres target tabungan dan riwayat transaksi terbaru.
  - Mode privasi untuk menyembunyikan nominal saldo.
- **Manajemen Dompet**: Buat, edit, dan arsipkan dompet (*Uang Tunai*, *Rekening Bank*, *E-Wallet*, *Tabungan*).
- **Manajemen Transaksi (Atomic)**: Catat pemasukan, pengeluaran, dan transfer antardompet. Transfer tidak dihitung sebagai pemasukan maupun pengeluaran. Pencarian, filter, sorting, dan konfirmasi hapus tersedia.
- **Target Tabungan (Bebas Double Counting)**: Buat target dengan deadline opsional, tambah atau tarik dana alokasi tanpa menghitungnya ulang sebagai pengeluaran atau aset baru.
- **Laporan Keuangan & Ekspor CSV**: Filter bulanan/tahunan, grafik perbandingan 12 bulan, rincian kategori, riwayat tabungan, serta ekspor transaksi ke file `.csv`.
- **Dukungan Progressive Web App (PWA)**:
  - Dapat diinstal ke layar utama Android, iOS, maupun desktop dalam mode `standalone`.
  - Tombol **Instal Sakuin** dan panduan instalasi khusus iOS Safari tersedia di halaman **Pengaturan**.
  - Service worker ringan (`public/sw.js`) dan halaman fallback `/offline` tanpa menyimpan cache data transaksi, saldo, autentikasi, atau API privat.
  - Mutasi transaksi, dompet, tabungan, dan anggaran dinonaktifkan otomatis saat offline demi menjaga konsistensi saldo.
  - Navigasi mobile kompatibel dengan *safe area* (`env(safe-area-inset-*)`).

---

## Tech Stack

- **Framework**: Next.js (App Router) + TypeScript
- **Styling**: Tailwind CSS + komponen UI bergaya editorial (Radix UI primitives)
- **Database & Auth**: Supabase PostgreSQL + Row Level Security (RLS) + Supabase Auth
- **Charts**: Recharts
- **Icons**: Lucide React
- **Deployment**: Vercel

---

## Cara Menjalankan di Lokal

### 1. Clone & Install Dependensi

```bash
npm install
```

### 2. Siapkan Proyek Supabase

1. Buat proyek baru di [Supabase](https://supabase.com).
2. Buka **SQL Editor** di dashboard Supabase Anda.
3. Salin seluruh isi file [`supabase/migrations/0001_init.sql`](./supabase/migrations/0001_init.sql), lalu jalankan (*Run*).
   - Skrip ini otomatis membuat tabel `profiles`, `wallets`, `categories`, `transactions`, `savings_goals`, `savings_contributions`, index, RLS policy, trigger pengguna baru, serta fungsi RPC atomic (`create_transaction_atomic`, `update_transaction_atomic`, `delete_transaction_atomic`, `contribute_savings_atomic`).
4. Salin seluruh isi file [`supabase/migrations/0002_admin_roles.sql`](./supabase/migrations/0002_admin_roles.sql), lalu jalankan (*Run*).
   - Skrip ini menambahkan tabel `public.user_roles`, mengisi semua pengguna existing sebagai `member`, membuat trigger role untuk pengguna baru, mengaktifkan RLS, serta membuat RPC admin (`admin_dashboard_stats`, `admin_list_users`, `admin_get_user`).
   - **Jangan mengubah `0001_init.sql`.** Migration admin berdiri sendiri dan aman dijalankan setelah migration awal.
5. Salin seluruh isi file [`supabase/migrations/0003_feedback_analytics.sql`](./supabase/migrations/0003_feedback_analytics.sql), lalu jalankan (*Run*).
   - Skrip ini menambahkan tabel `public.feedback`, `public.analytics_events`, dan `public.analytics_rate_limits`, RLS, trigger proteksi feedback, RPC member `submit_feedback`, RPC admin feedback, RPC tracking `track_page_view`, RPC rate limit atomik, serta RPC agregasi `admin_analytics_overview`.
   - **Jangan mengubah `0001_init.sql` atau `0002_admin_roles.sql`.** Migration V1.2 berdiri sendiri dan aman dijalankan setelah migration sebelumnya.
6. Salin seluruh isi file [`supabase/migrations/0004_smart_budgeting.sql`](./supabase/migrations/0004_smart_budgeting.sql), lalu jalankan (*Run*).
   - Skrip ini menambahkan tabel `public.budgets` (`id`, `user_id`, `category_id`, `month_start`, `limit_amount`, `created_at`, `updated_at`), foreign key, `unique (user_id, category_id, month_start)`, `check (limit_amount > 0)`, validasi `month_start`, trigger kepemilikan kategori pengeluaran, trigger `updated_at`, RLS owner-only tanpa policy admin, serta menambahkan `/anggaran` ke whitelist analytics `track_page_view`.
   - **Jangan mengubah `0001_init.sql`, `0002_admin_roles.sql`, maupun `0003_feedback_analytics.sql`.** Migration V1.3 berdiri sendiri dan aman dijalankan setelah migration sebelumnya.
7. Pada menu **Authentication → URL Configuration**:
   - Tambahkan `http://localhost:3000/auth/callback` (dan domain produksi Vercel Anda nanti) ke **Redirect URLs**.

### 3. Konfigurasi Environment Variables

Salin `.env.example` menjadi `.env.local`:

```bash
cp .env.example .env.local
```

Isi dengan kredensial dari **Project Settings → API** di Supabase:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

> **Penting:** Jangan pernah menyimpan `SUPABASE_SERVICE_ROLE_KEY` di sisi client atau meng-commit `.env.local` ke repository.

### 4. Menyiapkan Admin Pertama

Semua akun baru otomatis mendapat role `member`. Untuk menjadikan satu akun sebagai admin:

1. Daftar akun tersebut lewat halaman `/register`, lalu konfirmasi email bila diminta.
2. Buka **Supabase → SQL Editor**, lalu jalankan SQL berikut dengan mengganti email:

```sql
insert into public.user_roles (user_id, role)
select id, 'admin'
from auth.users
where email = 'email-admin@contoh.com'
on conflict (user_id) do update
  set role = 'admin';
```

3. Logout lalu login kembali. Admin akan diarahkan ke `/admin`; member tetap diarahkan ke `/dashboard`.
4. Untuk menurunkan role kembali menjadi member:

```sql
update public.user_roles
set role = 'member'
where user_id = (
  select id from auth.users where email = 'email-admin@contoh.com'
);
```

> Perubahan role hanya boleh dilakukan lewat SQL Editor atau service role. Trigger database menolak perubahan role dari sesi pengguna, dan aplikasi tidak menyediakan tombol ubah role.

### 5. Jalankan Development Server

```bash
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) di browser.

---

## Admin Area (V1.1 & V1.2)

| Route | Akses | Isi |
|---|---|---|
| `/admin` | Admin | Total pengguna, jumlah member/admin, pendaftaran hari ini & bulan ini, grafik pertumbuhan 12 bulan, dan pengguna terbaru |
| `/admin/users` | Admin | Pencarian nama/email, filter role, pagination, dan daftar identitas dasar pengguna |
| `/admin/users/[id]` | Admin | Detail nama, email, role, tanggal pendaftaran, dan ID pengguna |
| `/admin/feedback` | Admin | Statistik rating, distribusi bintang, pencarian, filter kategori/rating/status, pagination, dan daftar masukan member |
| `/admin/feedback/[id]` | Admin | Detail masukan, identitas pengirim, perubahan status, dan catatan internal admin |
| `/admin/analytics` | Admin | Total page view, perkiraan pengunjung unik, user aktif, proporsi tamu/member, grafik harian/bulanan, halaman populer, dan user terakhir aktif |

Halaman member:

| Route | Akses | Isi |
|---|---|---|
| `/masukan` | Member | Form rating 1–5, kategori, pesan maksimal 1000 karakter, dan riwayat masukan sendiri beserta statusnya |
| `/anggaran` | Member | Anggaran bulanan per kategori pengeluaran, CRUD, filter bulan/tahun, monitoring, pengeluaran tanpa anggaran |

Perilaku akses:

- Guest yang membuka rute admin atau `/masukan` diarahkan ke `/login?redirect=...`.
- Member yang membuka rute admin diarahkan ke `/dashboard`.
- Admin yang membuka halaman auth diarahkan ke `/admin`.
- Area admin hanya memuat navigasi admin dan tombol keluar; tidak ada tautan ke dashboard keuangan. Header mobile admin menyediakan tombol logout khusus.
- Halaman admin memakai layout dan navigasi terpisah, dengan loading skeleton, empty state, dan error boundary.

Batas keamanan:

- `public.user_roles` dilindungi RLS; pengguna hanya dapat membaca role miliknya, admin dapat membaca semua role.
- Tidak ada policy INSERT/UPDATE/DELETE untuk client. Trigger menolak perubahan role dari sesi pengguna.
- RPC admin memakai `security definer` dengan `search_path = ''`, memeriksa `public.is_admin()`, dan hanya memberikan field identitas dasar.
- Tabel keuangan (`wallets`, `transactions`, `savings_goals`, `savings_contributions`, `categories`, `budgets`) tetap owner-only. Tidak ada policy admin pada tabel tersebut. Admin tidak dapat melihat anggaran pribadi pengguna lain.
- Feedback ditulis lewat RPC `submit_feedback` yang memakai `auth.uid()`; client tidak dapat menentukan `user_id`. Member hanya dapat membaca feedback miliknya melalui RLS, dan catatan internal admin tidak termasuk kolom yang dapat dibaca member.
- `public.analytics_events` tidak dapat diakses langsung oleh `anon` maupun `authenticated`. Penulisan hanya lewat RPC `track_page_view`, pembacaan hanya lewat RPC agregasi admin.
- `SUPABASE_SERVICE_ROLE_KEY` tidak dipakai di aplikasi dan tidak boleh dikirim ke client.

### Privasi analitik

- Path yang dilacak dibatasi whitelist halaman publik/member: `/`, `/offline`, `/dashboard`, `/transaksi`, `/dompet`, `/tabungan`, `/anggaran`, `/laporan`, `/pengaturan`, dan `/masukan`.
- Halaman autentikasi (`/login`, `/register`, `/forgot-password`, `/reset-password`), area admin, auth callback, dan API tidak dilacak. Query string dan hash tidak pernah dikirim.
- Pengguna login diidentifikasi dari sesi Supabase yang tervalidasi (`auth.uid()`), bukan dari `user_id` kiriman client. Tamu memakai UUID pseudonim yang dibuat server dan disimpan dalam cookie `httpOnly`; UUID dari `localStorage`/client tidak dipercaya.
- Database menolak event duplikat dalam 4 detik dan membatasi 120 event per jam per identitas. Penghitung rate limit bersifat atomik dengan row lock, ditambah pagar global 300 event per menit dan 3.000 event per jam untuk mencegah banjir event lewat penggantian UUID tamu atau request bersamaan. Tidak ada alamat IP, user agent, atau fingerprint perangkat yang disimpan.

---

## Persiapan & Deploy ke Vercel

1. Push repository ke GitHub/GitLab/Bitbucket.
2. Impor repository di [Vercel](https://vercel.com/new).
3. Tambahkan Environment Variables di Vercel:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_SITE_URL` (isi dengan URL produksi Anda, mis. `https://sakuin.vercel.app`)
4. Klik **Deploy**.
5. Pastikan URL `https://<domain-anda>/auth/callback` sudah terdaftar di **Supabase → Authentication → URL Configuration → Redirect URLs**.
