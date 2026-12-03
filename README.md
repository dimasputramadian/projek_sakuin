# sakuin. — Personal Finance Tracker

> **Kenali uangmu. Atur hidupmu.**

**sakuin.** adalah aplikasi pencatat keuangan pribadi berbasis web yang dirancang khusus untuk mahasiswa dan anak muda Indonesia. Dibangun dengan gaya editorial minimalis retro-modern yang hangat, jujur, dan ringan.

---

## Fitur Utama

- **Landing Page & Autentikasi Lengkap**: Daftar, masuk, keluar, lupa kata sandi, reset kata sandi, dan proteksi rute berbasis Supabase Auth.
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
  - Mutasi transaksi, dompet, dan tabungan dinonaktifkan otomatis saat offline demi menjaga konsistensi saldo.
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
4. Pada menu **Authentication → URL Configuration**:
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

### 4. Jalankan Development Server

```bash
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) di browser.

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
