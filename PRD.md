# Product Requirements Document (PRD)
## Sakuin — Kenali uangmu. Atur hidupmu.

| Dokumen | Detail |
|---|---|
| Versi | 1.1 — Admin Foundation |
| Pemilik produk | Dimas Putra Madian |
| Jenis produk | Personal finance tracker (web app) |
| Target | Mahasiswa dan anak muda Indonesia |
| Platform | Mobile-first responsive web |
| Status | MVP + Admin Foundation; migration `0002_admin_roles.sql` perlu dijalankan di Supabase |
| Bahasa / mata uang | Indonesia / IDR |
| Zona waktu | Asia/Jakarta |

## 1. Product overview

Sakuin membantu pengguna mencatat pemasukan, pengeluaran, saldo dompet, dan tabungan tanpa kerumitan aplikasi akuntansi. Pengguna memasukkan transaksi secara manual dan memperoleh ringkasan keuangan yang otomatis diperbarui.

**Value proposition:** memahami uang pribadi dalam satu tempat, tanpa perlu spreadsheet, integrasi bank, atau pengetahuan akuntansi.

## 2. Problem statement

- Pengguna sering tidak tahu berapa uang yang sebenarnya tersisa.
- Saldo terpisah di rekening, e-wallet, dan uang tunai.
- Pengeluaran kecil sering tidak tercatat.
- Uang untuk target tertentu tercampur dengan uang belanja.
- Pencatatan manual sulit dipantau per bulan.

## 3. Tujuan produk dan ukuran keberhasilan

- Pengguna bisa mencatat transaksi rutin dalam waktu sekitar 15 detik setelah terbiasa.
- Pengguna dapat membedakan saldo total, pengeluaran, pemasukan, dan dana tabungan.
- Saldo selalu dapat direkonsiliasi dari transaksi dan saldo awal.
- Pengguna dapat melihat ringkasan setiap bulan tanpa menghitung manual.
- Seluruh fitur MVP berjalan dengan database nyata dan data terisolasi per akun.

Target waktu merupakan sasaran desain yang perlu divalidasi melalui uji penggunaan, bukan hasil pengujian yang sudah tercapai.

## 4. Target pengguna dan persona

**Persona utama:** mahasiswa berusia 18–25 tahun yang menerima uang saku, penghasilan freelance, atau gaji part-time. Ia menggunakan beberapa dompet (tunai, rekening, e-wallet), ingin mengatur pengeluaran, dan menabung untuk kebutuhan tertentu.

**Jobs to be done:** ketika menerima atau menggunakan uang, pengguna ingin segera mencatatnya agar mengetahui sisa uang yang tersedia dan kemajuan target tabungannya.

**Use cases:** mencatat uang bulanan, membeli makanan, membayar transportasi, top up e-wallet, menyisihkan dana servis HP, dan mereview pengeluaran akhir bulan.

## 5. Scope dan prioritas

| ID | Fitur | Prioritas |
|---|---|---|
| F01 | Landing page | P0 — MVP |
| F02 | Autentikasi dan profil | P0 — MVP |
| F03 | Dashboard ringkasan bulanan | P0 — MVP |
| F04 | CRUD transaksi | P0 — MVP |
| F05 | Dompet dan transfer antardompet | P0 — MVP |
| F06 | Target tabungan dan alokasi dana | P0 — MVP |
| F07 | Laporan dan export CSV | P0 — MVP |
| F08 | Kelola kategori pengguna | P0 — MVP |
| F09 | Sembunyikan nominal uang | P0 — MVP |
| F10 | Budget berdasarkan kategori | P1 — setelah MVP |
| F11 | PWA installable | P1 — Diimplementasikan |
| F12 | Catatan utang/piutang dan tagihan rutin | P2 — pengembangan berikutnya |
| F13 | Admin foundation: role, dashboard admin, daftar pengguna | P0 — V1.1 |

### Di luar scope MVP

Tidak ada AI chatbot, sinkronisasi rekening bank, pembayaran, investasi, pinjaman, OCR struk, kalkulasi pajak, multi-currency, kolaborasi rekening, atau notifikasi otomatis. Aplikasi tidak mengirim, menyimpan, atau memindahkan uang sungguhan. Semua saldo adalah catatan pengguna.

Admin foundation V1.1 hanya mencakup role dan identitas dasar pengguna. Manajemen role dari UI, analitik feedback/visitor, dan alat operasional lanjutan berada di luar scope V1.1 (V1.2).

## 6. User journey

1. Pengunjung membuka landing page dan memahami manfaat Sakuin.
2. Pengunjung mendaftar atau login.
3. Onboarding singkat: buat minimal satu dompet, isi nama, jenis, saldo awal dan tanggal saldo awal. Pengguna dapat menambah dompet berikutnya nanti.
4. Dashboard menampilkan keadaan keuangan sesungguhnya; jika belum ada transaksi, tampilkan empty state.
5. Pengguna menekan Tambah Transaksi, memilih jenis, memasukkan nominal, memilih dompet/kategori dan menyimpan.
6. Saldo dan ringkasan bulan terkait otomatis berubah.
7. Pengguna dapat membuat target tabungan dan mengalokasikan sebagian saldo yang tersedia.
8. Pengguna membuka laporan untuk meninjau kondisi bulanan atau mengunduh CSV.

## 7. Functional requirements

### F01 — Landing page

- Navbar: wordmark “sakuin.”, Fitur, Masuk, Mulai Mencatat.
- Hero: “Kenali uangmu. Atur hidupmu.” dengan tipografi tebal, aksen mint.
- Deskripsi singkat, CTA, preview dashboard dengan label data ilustrasi, tiga manfaat inti, footer minimal.
- Seluruh CTA berfungsi dan mengarahkan ke halaman yang benar.
- Pengguna yang sudah login dapat langsung masuk dashboard.

### F02 — Autentikasi dan profil

- Daftar dan login email/password; gunakan verifikasi email sesuai konfigurasi Supabase.
- Reset password, logout, persistent session, dan protected routes.
- Profil: nama tampilan, email akun (perubahan mengikuti alur verifikasi penyedia bila diaktifkan), preferensi sembunyikan saldo.
- Pengguna tidak dapat melihat data akun lain.
- Jangan menyimpan password sendiri di tabel aplikasi.

### F03 — Dashboard

Tampilkan dua kelompok statistik yang jelas berbeda:
- **Posisi sekarang:** total saldo, dana dialokasikan ke tabungan aktif, saldo bebas dibelanjakan.
- **Ringkasan periode:** pemasukan, pengeluaran, arus kas bersih, dan tabungan bersih bulan yang dipilih.

Komponen lainnya:
- Filter bulan/tahun; default bulan ini dalam waktu Jakarta.
- Grafik pemasukan/pengeluaran sesuai periode.
- Distribusi pengeluaran per kategori.
- Progres target tabungan.
- Lima transaksi terbaru pada periode yang dipilih.
- Aksi cepat Tambah Transaksi dan akses ke laporan detail.

Saldo saat ini tidak berubah ketika filter laporan diubah; statistik historis harus jelas berlabel periode.

### F04 — Transaksi

**Field umum:** jenis (income/expense/transfer), nominal IDR, tanggal transaksi, catatan opsional.

| Jenis | Input tambahan | Dampak |
|---|---|---|
| Pemasukan | Dompet tujuan, kategori | Menambah saldo dompet dan pemasukan |
| Pengeluaran | Dompet sumber, kategori | Mengurangi saldo dompet dan menambah pengeluaran |
| Transfer | Dompet sumber dan tujuan berbeda | Mengurangi satu dompet dan menambah dompet lain |

- Tambah, edit, hapus dengan konfirmasi.
- Nominal wajib bilangan bulat positif (Rupiah), tidak menggunakan floating point.
- Transaksi masa depan tidak diperbolehkan dalam MVP; tanggal tidak boleh mendahului tanggal saldo awal dompet terkait.
- Filter tanggal, jenis, kategori, dan dompet. Pencarian catatan dan sorting tanggal.
- Daftar transaksi mendukung pagination.
- Setelah mutasi berhasil, refresh data terkait. Jika gagal, tampilkan pesan dan jangan mengubah angka.
- Edit/hapus transfer diproses sebagai satu transaksi atomik.

### F05 — Dompet

- Buat, ubah nama/jenis, tetapkan saldo awal dan tanggal saldo awal saat pembuatan.
- Jenis: cash, bank, e-wallet, dan savings.
- Daftar dompet menampilkan saldo aktual masing-masing.
- Saldo awal bukan pemasukan dan tidak termasuk laporan arus kas.
- Saldo awal hanya dapat dikoreksi sebelum ada transaksi atau alokasi terkait.
- Arsip dompet hanya jika saldo aktual dan alokasi aktif nol; riwayat tetap dapat dibaca. Dompet arsip tidak menerima transaksi baru.
- Transfer bukan pemasukan atau pengeluaran. Biaya transfer dicatat sebagai pengeluaran terpisah jika diperlukan.

### F06 — Target tabungan

- Buat target: nama, nominal target positif, deadline opsional.
- Alokasikan dana dari dompet aktif; pilih nominal dan tanggal (tanggal server saat ini untuk MVP).
- Tarik alokasi untuk mengembalikan dana ke saldo bebas dompet asal.
- Target menampilkan jumlah dialokasikan, persentase progres, deadline, dan riwayat alokasi.
- Jika progres mencapai 100%, tampilkan status tercapai; nominal lebih dari target diperbolehkan dan bar visual maksimal 100%.
- Target dapat diarsipkan setelah seluruh dana yang dialokasikan dilepas; riwayat tetap ada.
- Alokasi bersifat earmarking (penandaan saldo yang sudah dimiliki), bukan transaksi keluar atau pertambahan uang baru.
- Dana yang benar-benar dibelanjakan untuk target harus dilepas dari alokasi dahulu, lalu dicatat sebagai pengeluaran.

### F07 — Laporan

- Filter periode bulan/tahun, dompet dan kategori sesuai konteks.
- Grafik pemasukan vs pengeluaran, rincian per kategori, ringkasan tabungan bersih.
- Arus kas bersih = pemasukan − pengeluaran periode tersebut.
- Transfer tidak masuk grafik arus kas ataupun pengeluaran kategori.
- Export CSV dari daftar transaksi yang sudah difilter, berisi tanggal, jenis, nominal IDR, kategori, dompet sumber, dompet tujuan, dan catatan.
- Data kosong menghasilkan zero state, bukan grafik palsu.

### F08 — Kategori

Kategori awal pemasukan: Uang saku, Gaji, Freelance, Hadiah, Lainnya.
Kategori awal pengeluaran: Makan & minum, Transportasi, Belanja, Pendidikan, Hiburan, Langganan, Kesehatan, Lainnya.

- Pengguna boleh membuat/mengubah nama kategori miliknya.
- Kategori wajib sesuai jenis income atau expense; transfer tidak memerlukan kategori.
- Kategori yang digunakan transaksi lama hanya boleh diarsipkan, bukan dihapus permanen.
- Kategori default dibuat secara idempotent untuk setiap pengguna.

### F09 — Privasi tampilan

Tombol mata untuk menyembunyikan nominal pada dashboard dan ringkasan dompet; simpan preferensi pengguna. Ini pengaturan tampilan, bukan pengganti keamanan akun. Form input tetap menampilkan nominal yang dimasukkan.

### F11 — Progressive Web App (PWA)

- Web App Manifest (`manifest.webmanifest`) dengan `display: "standalone"`, `start_url: "/dashboard"`, serta palet Cream (`#FAF2E8`), Mint (`#9ACEC8`), Orange (`#E99B35`), dan Dark Ink (`#241A16`).
- Ikon aplikasi original ukuran `192x192` dan `512x512` (termasuk `maskable` icon dan `apple-touch-icon` `180x180`).
- Halaman Pengaturan menyediakan tombol **"Instal Sakuin"** (untuk browser yang mendukung `beforeinstallprompt` seperti Chrome/Edge Android & desktop) serta panduan instalasi langkah demi langkah untuk iOS Safari.
- Service worker ringan (`sw.js`) hanya meng-cache aset statis shell (`/_next/static/`, `/icons/`, dan halaman `/offline`).
- **Larangan cache data sensitif:** Service worker tidak boleh meng-cache data transaksi, saldo, autentikasi, atau respons API privat.
- **Larangan transaksi offline:** Seluruh mutasi transaksi, dompet, dan alokasi tabungan dinonaktifkan saat offline untuk mencegah inkonsistensi saldo.
- Navigasi mobile mendukung `viewport-fit=cover` dan `env(safe-area-inset-*)` agar aman di perangkat berponi maupun mode standalone.

### F13 — Admin foundation (V1.1)

- Role aplikasi hanya `admin` dan `member`; semua pengguna baru dan existing default `member`.
- Tabel `public.user_roles` terpisah dari `profiles`, dilindungi RLS, dan tidak memiliki policy tulis untuk client.
- Pengguna hanya dapat membaca role miliknya; admin dapat membaca seluruh role dan profil dasar pengguna.
- Pengguna tidak dapat mengubah role miliknya sendiri atau role pengguna lain dari aplikasi.
- Halaman `/admin` menampilkan total pengguna, jumlah member/admin, pendaftaran hari ini dan bulan ini (Asia/Jakarta), grafik pertumbuhan 12 bulan, serta pengguna terbaru.
- Halaman `/admin/users` menampilkan nama, email, role, tanggal pendaftaran, pencarian nama/email, filter role, dan pagination.
- Halaman `/admin/users/[id]` menampilkan detail identitas dasar pengguna dan batas akses admin.
- Akses halaman admin divalidasi di proxy, server layout/page, dan RPC database. Guest diarahkan ke login; member diarahkan ke `/dashboard`; admin diarahkan ke `/admin` setelah login.
- Admin tetap dapat mengakses dashboard keuangan pribadinya sendiri.
- Admin tidak dapat mengakses dompet, transaksi, tabungan, laporan, atau saldo pengguna lain. Tidak ada policy admin pada tabel keuangan.
- Area admin memakai layout dan navigasi terpisah dengan loading skeleton, empty state, error boundary, dan tampilan responsif.
- Perubahan role hanya dilakukan lewat SQL Editor/service role; panduan promosi admin pertama tersedia di README.

## 8. Business rules dan kalkulasi

Gunakan data transaksi sebagai sumber kebenaran saldo. Jangan menyimpan saldo mutable yang bisa tidak sesuai dengan ledger.

- Saldo aktual dompet = saldo awal + pemasukan + transfer masuk − pengeluaran − transfer keluar.
- Saldo total = jumlah saldo aktual semua dompet milik pengguna.
- Alokasi aktif dompet = jumlah kontribusi tabungan − jumlah penarikan alokasi dari dompet tersebut.
- Saldo bebas dompet = saldo aktual dompet − alokasi aktif dompet.
- Saldo bebas total = jumlah saldo bebas seluruh dompet.
- Tabungan bersih bulan ini = total alokasi masuk pada bulan ini − total alokasi dilepas pada bulan ini.
- Progres target = total alokasi aktif target / nominal target × 100%.
- Saldo aktual tidak berubah ketika uang hanya dialokasikan atau dilepas dari tabungan.
- Pengeluaran/transfer keluar tidak boleh melebihi saldo bebas sumber.
- Setelah create/update/delete, semua saldo dompet yang terpengaruh harus tetap tidak negatif, tidak lebih rendah dari dana teralokasi, dan alokasi tidak boleh negatif.
- Penarikan alokasi dibatasi nilai yang masih tersimpan pada pasangan target–dompet.
- Validasi kepemilikan, perhitungan saldo, dan mutasi dilakukan dalam satu operasi database yang atomik, dengan penguncian yang mencegah penarikan bersamaan menghasilkan overspending.
- Untuk koreksi transaksi historis, cek konsistensi saldo akhir dan urutan transaksi sejak tanggal yang terdampak; dalam MVP tolak koreksi yang menyebabkan saldo historis aktual negatif. Alokasi tabungan menggunakan waktu server untuk menjaga urutan.
- Seluruh agregasi bulanan memakai tanggal bisnis Asia/Jakarta; simpan timestamp audit sebagai timestamptz.

**Contoh:** saldo awal Rp0, pemasukan Rp2.000.000, pengeluaran Rp550.000, alokasi target Rp600.000. Saldo total Rp1.450.000; dana alokasi Rp600.000; saldo bebas Rp850.000; arus kas bersih Rp1.450.000. Transfer Rp200.000 dari rekening ke e-wallet tidak mengubah total tersebut.

## 9. Information architecture

| Route | Halaman |
|---|---|
| / | Landing page |
| /login | Masuk |
| /register | Daftar |
| /forgot-password | Reset password |
| /auth/callback | Callback auth |
| /onboarding | Setup dompet awal |
| /dashboard | Ringkasan |
| /transaksi | Daftar dan form transaksi |
| /dompet | Kelola dompet |
| /tabungan | Target tabungan |
| /laporan | Laporan |
| /pengaturan | Profil dan kategori |
| /admin | Dashboard admin (khusus admin) |
| /admin/users | Daftar pengguna (khusus admin) |
| /admin/users/[id] | Detail pengguna (khusus admin) |

Desktop: sidebar sederhana untuk Dashboard, Transaksi, Dompet, Tabungan, Laporan, Pengaturan, ditambah tautan **Area Admin** hanya untuk admin. Mobile: bottom navigation untuk Beranda, Transaksi, Dompet, Tabungan, dan Lainnya (akses Laporan/Pengaturan), dengan akses admin di header. Area `/admin` memakai sidebar/navigasi terpisah dan tautan kembali ke dashboard keuangan. Tombol tambah transaksi mudah dijangkau, tanpa menutupi konten.

## 10. Design system — editorial minimalism

**Referensi:** gambar yang diberikan pemilik produk sebagai inspirasi gaya, bukan untuk mereplikasi situs atau identitas merek lain secara persis.

| Token | Nilai | Penggunaan |
|---|---|---|
| Cream | #FAF2E8 | Background utama |
| Mint | #9ACEC8 | Highlight dan section penting |
| Orange | #E99B35 | Aksen/call to action |
| Ink | #241A16 | Heading, teks, tombol utama |
| White | #FFFFFF | Surface selektif |

- Heading: Bricolage Grotesque (bold); body: DM Sans; fallback sans-serif.
- Editorial typography, komposisi asimetris yang terkontrol pada landing, whitespace, warna solid, border tipis, ikon Lucide fungsional.
- Radius dan shadow seperlunya, tidak semua elemen menjadi card.
- Dashboard lebih utilitarian daripada landing; angka besar dengan tabular numerals, tabel/daftar yang nyaman, visualisasi yang jelas.
- Gunakan label dan tanda +/− selain warna untuk membedakan pemasukan dan pengeluaran.
- Aksen warna tidak wajib digunakan sebagai teks kecil; gunakan ink untuk menjaga kontras.
- Tidak ada gradient biru-ungu, glassmorphism, efek glow, emoji sebagai ikon, ilustrasi generik AI, dan animasi berat.
- Sediakan focus state, label form, keyboard navigation, target sentuh yang memadai.
- Uji viewport 360, 390, 768, 1024, dan 1440 px; tidak boleh ada horizontal overflow.
- Light theme menjadi prioritas MVP; dark mode boleh ditambahkan setelah fungsi inti stabil.

## 11. Arsitektur teknis

- Next.js App Router + TypeScript; minimalkan Client Components yang tidak diperlukan.
- Tailwind CSS, shadcn/ui sebagai primitive yang dikustomisasi, Lucide Icons.
- Recharts untuk grafik seperlunya.
- Supabase PostgreSQL + Auth + RLS.
- Server-side auth dan Route Handlers/Server Actions sesuai kebutuhan. Business rules kritis berada dalam transaksi/RPC database, bukan semata di frontend.
- Vercel untuk deployment, Supabase untuk database.
- Validasi input sisi klien dan server, pemisahan komponen UI dan domain finance.
- Tidak ada integrasi AI atau API finansial eksternal.

### Data model (logical schema)

Seluruh tabel milik pengguna mempunyai owner via user_id yang mereferensikan auth.users. Gunakan UUID, timestamps, FK, CHECK, serta indeks user_id dan tanggal yang relevan.

| Tabel | Field inti |
|---|---|
| profiles | id (=auth.users.id), display_name, hide_amounts, created_at, updated_at |
| user_roles | user_id (=auth.users.id), role (`admin`/`member`), created_at, updated_at |
| wallets | id, user_id, name, type, opening_balance_idr, opening_date, archived_at, created_at |
| categories | id, user_id, name, type, archived_at |
| transactions | id, user_id, type, amount_idr, source_wallet_id (nullable), destination_wallet_id (nullable), category_id (nullable), transaction_date, note, created_at, updated_at |
| savings_goals | id, user_id, name, target_amount_idr, deadline (nullable), archived_at, created_at |
| savings_contributions | id, user_id, goal_id, wallet_id, direction (allocate/release), amount_idr, created_at |

Gunakan bigint atau integer fixed precision untuk nominal IDR; validasi representasi aman pada batas aplikasi. Buat unique constraint dan FK komposit (user_id, id) atau mekanisme setara untuk mencegah relasi lintas pemilik. Tentukan source/destination/category yang valid untuk tiap tipe transaksi dengan constraint. Indeks untuk pencarian transaksi dan alokasi per pemilik.

RLS aktif untuk seluruh tabel aplikasi; penyimpanan langsung ke tabel finansial yang membutuhkan operasi atomic harus dibatasi agar tidak dapat melewati prosedur bisnis. Jika menggunakan SECURITY DEFINER, tetapkan search_path aman, verifikasi auth.uid(), batasi execute grant, dan validasi seluruh foreign key/kepemilikan. Tidak mengandalkan ID pengguna yang dikirim client. Jangan menaruh service role key di client.

Admin memakai helper `public.is_admin()` yang `security definer` dan tidak rekursif. RPC admin hanya mengembalikan identitas dasar dari `auth.users`/`profiles` dan selalu memeriksa `is_admin()` di server. Tidak ada policy admin pada tabel keuangan, sehingga admin tidak dapat membaca data pribadi pengguna lain meskipun memanggil API langsung.

## 12. Nonfunctional requirements

- Responsif, dapat digunakan dengan keyboard, kontras teks memadai, label/error form yang jelas.
- Loading, empty, validation, error, dan success state untuk setiap alur penting.
- Pertahankan input saat gagal menyimpan; cegah submit ganda.
- Gunakan pagination dan agregasi terfilter; hindari fetch berulang dan query N+1.
- Data private per user; tidak bocor melalui cache, URL, response API, atau log.
- HTTPS di production; sesi dan auth mengikuti penyedia resmi.
- .env.example hanya placeholder; .env.local diabaikan Git.
- Tidak ada toggle/CTA dummy atau data mock pada akun produksi.
- Target interaksi responsif di koneksi normal; ukur kinerja production sebelum rilis, jangan menambahkan library berat tanpa kebutuhan.

## 13. Acceptance criteria dan test cases

| ID | Skenario | Hasil yang harus terjadi |
|---|---|---|
| T01 | User daftar/login/logout | Akses dashboard memerlukan sesi; logout menutup akses protected routes |
| T02 | Buat dompet saldo awal Rp100.000 | Saldo aktual benar; pemasukan bulan ini tetap Rp0 |
| T03 | Tambah pemasukan Rp50.000 | Saldo dan pemasukan bertambah Rp50.000 |
| T04 | Tambah pengeluaran Rp20.000 | Saldo berkurang dan pengeluaran bertambah Rp20.000 |
| T05 | Transfer Rp30.000 ke dompet lain | Saldo sumber turun, tujuan naik; total dan arus kas tetap |
| T06 | Edit/hapus transaksi atau transfer | Semua saldo dan laporan terkait konsisten; tanpa mutasi separuh |
| T07 | Alokasi tabungan Rp40.000 | Saldo aktual tetap, saldo bebas turun, progres naik |
| T08 | Lepas alokasi Rp10.000 | Saldo bebas naik, progres turun, saldo aktual tetap |
| T09 | Pengeluaran melebihi saldo bebas | Ditolak tanpa perubahan data |
| T10 | Dua request bersamaan melebihi dana tersedia | Hanya operasi valid yang sukses |
| T11 | Filter bulan berbeda | Statistik periode berubah, saldo sekarang tetap |
| T12 | Pengguna A mencoba membaca/mengubah ID milik B | Ditolak server/database |
| T13 | Input tanggal/nominal atau dompet transfer tidak valid | Ditolak dengan pesan yang dapat dipahami |
| T14 | Export transaksi dengan filter | CSV sesuai data terpilih; sanitasi formula injection pada catatan |
| T15 | Buka mobile 360 px | Tidak ada overflow, navigasi dan modal/form dapat digunakan |
| T16 | Arsip dompet/target yang masih memiliki saldo/alokasi | Ditolak; arsip kosong tetap menyimpan riwayat |
| T17 | Gagal jaringan saat submit | Tidak membuat transaksi ganda; pengguna memperoleh pesan error |
| T18 | Guest/member membuka `/admin` atau endpoint admin | Guest diarahkan ke login; member diarahkan ke dashboard; RPC menolak dengan error otorisasi |
| T19 | Pengguna mencoba mengubah role sendiri atau pengguna lain | Ditolak database; tidak ada jalur tulis role dari client |
| T20 | Admin mencoba membaca dompet/transaksi/tabungan pengguna lain | Ditolak RLS; area admin hanya menampilkan identitas dasar |
| T21 | Admin login, lalu membuka dashboard keuangan | Admin diarahkan ke `/admin` saat login tanpa tujuan spesifik dan tetap dapat membuka `/dashboard` miliknya |

Unit test untuk kalkulasi, integration test untuk database/RLS dan transaksi atomic, serta smoke test alur end-to-end. Uji data baru dan data yang sudah ada.

## 14. Milestone implementasi

| Tahap | Deliverable |
|---|---|
| 1 — Foundation | Scaffold, design tokens, landing page, app shell, migration, setup auth |
| 2 — Finance core | Onboarding, dompet, kategori, transaksi, transfer, business rules |
| 3 — Insights | Dashboard, ringkasan bulanan, savings goals, laporan, CSV |
| 4 — Hardening | RLS tests, integration tests, validasi, responsive refinement, production build dan deployment readiness |
| 5 — Admin foundation (V1.1) | Role `admin`/`member`, RLS `user_roles`, RPC admin, dashboard & daftar pengguna, redirect berbasis role, dokumentasi promosi admin |

Target awal empat hari pengerjaan intensif sebagai estimasi, bukan tenggat pasti. Jangan mulai fitur P1 sebelum P0 lulus pengujian.

## 15. Definition of done

- Semua fungsi P0 diimplementasikan dan end-to-end working memakai Supabase yang dikonfigurasi.
- Admin foundation V1.1: migration `0002_admin_roles.sql` tersedia, role default member, akses admin divalidasi server + RLS, dan data keuangan pengguna lain tetap tertutup.
- Seluruh acceptance criteria kritis lulus; tidak ada kebocoran data atau double counting.
- Lint, TypeScript check, tests, dan production build lulus.
- UI mengikuti design direction, tampil baik pada mobile dan desktop.
- README, .env.example, SQL migration, panduan konfigurasi Supabase, dan deployment tersedia.
- Jika konfigurasi atau akses eksternal belum disediakan, tandai bagian yang benar-benar terblokir, selesaikan bagian independen, dan jangan mengklaim pengujian/deployment telah berhasil tanpa bukti.

## 16. Instruksi untuk coding agent

Baca PRD ini sebelum implementasi. Jadikan dokumen ini sumber kebutuhan produk bersama gambar referensi dan master prompt. Mulai dari tahap 1, lakukan perubahan sebagai fitur nyata, dan lanjutkan tahap berikutnya setelah memvalidasi hasil masing-masing. Utamakan kesederhanaan, akurasi keuangan, keamanan data, dan UI dengan identitas visual yang konsisten. Jangan melakukan scope creep.

Jika terdapat konflik spesifikasi, prioritaskan ketepatan saldo, keamanan, dan scope MVP; dokumentasikan keputusan yang diambil. Jangan membuat akun palsu, memasukkan secret, atau mengklaim sukses deploy tanpa akses dan hasil terverifikasi.
