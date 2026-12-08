import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  ArrowUpRight,
  ArrowDownLeft,
  ArrowLeftRight,
  Wallet,
  Target,
  FileSpreadsheet,
  ShieldCheck,
  Eye,
} from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#FAF2E8] text-[#241A16] flex flex-col">
      {/* Navbar sederhana */}
      <header className="border-b border-[#241A16]/15 bg-[#FAF2E8]/95 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Logo href="/" size="md" />

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[#6E5E56]">
            <a
              href="#fitur"
              className="hover:text-[#241A16] transition-colors"
            >
              Fitur Utama
            </a>
            <a
              href="#prinsip"
              className="hover:text-[#241A16] transition-colors"
            >
              Tanpa Double Counting
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Button asChild variant="ghost" size="sm">
              <Link href="/login">Masuk</Link>
            </Button>
            <Button asChild variant="default" size="sm">
              <Link href="/register">Mulai Mencatat</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-16 sm:pt-20 sm:pb-24">
          <div className="max-w-3xl">
            <div className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-[#241A16]/25 bg-white px-3.5 py-1 text-xs font-semibold text-[#241A16] mb-6">
              <span className="h-2 w-2 rounded-full bg-[#E99B35]" />
              Untuk mahasiswa & anak muda Indonesia
            </div>

            <h1 className="animate-fade-up stagger-1 font-heading text-4xl sm:text-6xl font-extrabold tracking-tight text-[#241A16] leading-[1.08]">
              Kenali uangmu.{" "}
              <span className="relative inline-block px-2 py-0.5 bg-[#9ACEC8] rounded-md border border-[#241A16]/20">
                Atur hidupmu.
              </span>
            </h1>

            <p className="animate-fade-up stagger-2 mt-6 text-base sm:text-lg text-[#6E5E56] leading-relaxed max-w-2xl">
              Sakuin membantu kamu mencatat arus kas harian, memisahkan saldo
              antar dompet, dan menyisihkan tabungan secara jujur—tanpa rumus
              rumit dan tanpa tampilan yang bikin pusing.
            </p>

            <div className="animate-fade-up stagger-3 mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <Button
                asChild
                size="lg"
                variant="default"
                className="px-7 group animate-cta-bounce"
              >
                <Link href="/register">
                  Mulai Mencatat
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/login">Sudah punya akun</Link>
              </Button>
            </div>
          </div>

          {/* Preview Dashboard Editorial */}
          <div className="animate-fade-up stagger-4 mt-14 sm:mt-16 rounded-2xl border border-[#241A16] bg-white p-4 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#E2D5C5]">
              <div className="flex items-center gap-3">
                <span className="font-heading font-extrabold text-lg text-[#241A16]">
                  Ringkasan Desember 2026
                </span>
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#F3E7D7] text-[#6E5E56]">
                  Pratinjau
                </span>
              </div>
              <div className="inline-flex items-center gap-2 text-xs font-medium text-[#6E5E56]">
                <Eye className="h-3.5 w-3.5" />
                Mode nominal terlihat
              </div>
            </div>

            {/* Angka Utama (tanpa membungkus semuanya dalam card berat) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 py-6 border-b border-[#E2D5C5]">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#6E5E56]">
                  Total Saldo Dompet
                </p>
                <p className="font-heading text-2xl sm:text-3xl font-extrabold text-[#241A16] tabular-nums mt-1">
                  Rp4.850.000
                </p>
                <p className="text-xs text-[#6E5E56] mt-1">
                  Dari 3 dompet aktif
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#6E5E56]">
                  Tersedia Dibelanjakan
                </p>
                <p className="font-heading text-2xl sm:text-3xl font-extrabold text-[#2A7B6F] tabular-nums mt-1">
                  Rp2.650.000
                </p>
                <p className="text-xs text-[#6E5E56] mt-1">
                  Setelah alokasi tabungan
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#6E5E56]">
                  Pemasukan Bulan Ini
                </p>
                <p className="font-heading text-2xl font-bold text-[#241A16] tabular-nums mt-1">
                  +Rp3.200.000
                </p>
                <p className="text-xs text-[#2A7B6F] mt-1">
                  Uang saku & freelance
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#6E5E56]">
                  Pengeluaran Bulan Ini
                </p>
                <p className="font-heading text-2xl font-bold text-[#241A16] tabular-nums mt-1">
                  -Rp1.420.000
                </p>
                <p className="text-xs text-[#E99B35] font-medium mt-1">
                  44% dari pemasukan
                </p>
              </div>
            </div>

            {/* Grid bawah preview: Target Tabungan + Transaksi Terakhir */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-6">
              <div className="lg:col-span-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-heading text-base font-bold text-[#241A16]">
                    Target Tabungan
                  </h2>
                  <span className="text-xs font-semibold text-[#6E5E56]">
                    Alokasi: Rp2.200.000
                  </span>
                </div>

                <div className="space-y-4">
                  <div className="rounded-xl bg-[#FAF2E8] border border-[#E2D5C5] p-4">
                    <div className="flex items-center justify-between text-sm font-semibold">
                      <span>Dana Darurat Kos</span>
                      <span className="tabular-nums">73%</span>
                    </div>
                    <div className="mt-2 h-2.5 w-full rounded-full bg-white border border-[#241A16]/15 overflow-hidden">
                      <div
                        className="h-full bg-[#9ACEC8]"
                        style={{ width: "73%" }}
                      />
                    </div>
                    <div className="mt-2 flex justify-between text-xs text-[#6E5E56] tabular-nums">
                      <span>Rp2.200.000</span>
                      <span>Target Rp3.000.000</span>
                    </div>
                  </div>

                  <div className="rounded-xl bg-[#FAF2E8] border border-[#E2D5C5] p-4">
                    <div className="flex items-center justify-between text-sm font-semibold">
                      <span>Upgrade Laptop Kuliah</span>
                      <span className="tabular-nums">40%</span>
                    </div>
                    <div className="mt-2 h-2.5 w-full rounded-full bg-white border border-[#241A16]/15 overflow-hidden">
                      <div
                        className="h-full bg-[#E99B35]"
                        style={{ width: "40%" }}
                      />
                    </div>
                    <div className="mt-2 flex justify-between text-xs text-[#6E5E56] tabular-nums">
                      <span>Rp2.000.000</span>
                      <span>Target Rp5.000.000</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="animate-fade-left stagger-5 lg:col-span-7">
                <h2 className="font-heading text-base font-bold text-[#241A16] mb-3">
                  Catatan Terbaru
                </h2>
                <div className="divide-y divide-[#E2D5C5]">
                  <div className="py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="h-9 w-9 rounded-lg bg-[#FCECD4] border border-[#241A16]/15 flex items-center justify-center shrink-0">
                        <ArrowUpRight className="h-4 w-4 text-[#241A16]" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">
                          Kopi & Makan Siang Kampus
                        </p>
                        <p className="text-xs text-[#6E5E56]">
                          Makan & Minum · QRIS E-Wallet
                        </p>
                      </div>
                    </div>
                    <span className="font-heading font-bold text-sm tabular-nums text-[#C94A38] shrink-0">
                      -Rp42.000
                    </span>
                  </div>

                  <div className="py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="h-9 w-9 rounded-lg bg-[#E1F2F0] border border-[#241A16]/15 flex items-center justify-center shrink-0">
                        <ArrowDownLeft className="h-4 w-4 text-[#2A7B6F]" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">
                          Proyek Desain Poster
                        </p>
                        <p className="text-xs text-[#6E5E56]">
                          Gaji & Freelance · Rekening Bank
                        </p>
                      </div>
                    </div>
                    <span className="font-heading font-bold text-sm tabular-nums text-[#2A7B6F] shrink-0">
                      +Rp750.000
                    </span>
                  </div>

                  <div className="py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="h-9 w-9 rounded-lg bg-[#F3E7D7] border border-[#241A16]/15 flex items-center justify-center shrink-0">
                        <ArrowLeftRight className="h-4 w-4 text-[#241A16]" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">
                          Top up E-Wallet mingguan
                        </p>
                        <p className="text-xs text-[#6E5E56]">
                          Rekening Bank → E-Wallet
                        </p>
                      </div>
                    </div>
                    <span className="font-heading font-bold text-sm tabular-nums text-[#6E5E56] shrink-0">
                      Rp300.000
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Penjelasan Fitur Utama */}
        <section
          id="fitur"
          className="border-t border-[#241A16]/15 bg-white py-16 sm:py-20"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="max-w-xl mb-12">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#E99B35]">
                Fitur Utama
              </p>
              <h2 className="font-heading text-3xl sm:text-4xl font-extrabold text-[#241A16] mt-2">
                Dibuat untuk kebiasaan mencatat yang realistis.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              <div className="space-y-3">
                <div className="h-10 w-10 rounded-lg bg-[#9ACEC8] border border-[#241A16] flex items-center justify-center">
                  <Wallet className="h-5 w-5 text-[#241A16]" />
                </div>
                <h3 className="font-heading text-lg font-bold">
                  Multi-Dompet Rapi
                </h3>
                <p className="text-sm text-[#6E5E56] leading-relaxed">
                  Pisahkan uang tunai, rekening bank, e-wallet, dan tabungan.
                  Transfer antardompet tercatat rapi tanpa mengacaukan total
                  pengeluaran.
                </p>
              </div>

              <div className="space-y-3">
                <div className="h-10 w-10 rounded-lg bg-[#FCECD4] border border-[#241A16] flex items-center justify-center">
                  <Target className="h-5 w-5 text-[#241A16]" />
                </div>
                <h3 className="font-heading text-lg font-bold">
                  Target Tabungan Jelas
                </h3>
                <p className="text-sm text-[#6E5E56] leading-relaxed">
                  Alokasikan dana untuk target tertentu, pantau progress bar,
                  dan lihat sisa saldo yang benar-benar aman untuk dibelanjakan.
                </p>
              </div>

              <div className="space-y-3">
                <div className="h-10 w-10 rounded-lg bg-[#FAF2E8] border border-[#241A16] flex items-center justify-center">
                  <FileSpreadsheet className="h-5 w-5 text-[#241A16]" />
                </div>
                <h3 className="font-heading text-lg font-bold">
                  Laporan & Ekspor CSV
                </h3>
                <p className="text-sm text-[#6E5E56] leading-relaxed">
                  Evaluasi pengeluaran per kategori setiap bulan, bandingkan
                  arus kas, dan unduh riwayat transaksi ke format CSV kapan saja.
                </p>
              </div>

              <div className="space-y-3">
                <div className="h-10 w-10 rounded-lg bg-[#E1F2F0] border border-[#241A16] flex items-center justify-center">
                  <ShieldCheck className="h-5 w-5 text-[#241A16]" />
                </div>
                <h3 className="font-heading text-lg font-bold">
                  Privasi & Keamanan
                </h3>
                <p className="text-sm text-[#6E5E56] leading-relaxed">
                  Sembunyikan nominal saldo saat membuka aplikasi di tempat
                  umum. Data dilindungi Row Level Security di PostgreSQL.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Prinsip Anti Double Counting */}
        <section
          id="prinsip"
          className="border-t border-[#241A16]/15 bg-[#FAF2E8] py-16 sm:py-20"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <span className="inline-block bg-[#E99B35] text-[#241A16] text-xs font-semibold px-3 py-1 rounded-full border border-[#241A16]/20">
                Akuntansi Pribadi yang Jujur
              </span>
              <h2 className="font-heading text-3xl font-extrabold text-[#241A16]">
                Pindah dompet bukan pengeluaran. Menabung bukan belanja.
              </h2>
              <p className="text-sm sm:text-base text-[#6E5E56] leading-relaxed">
                Banyak aplikasi catatan keuangan membuat angka pengeluaranmu
                membengkak saat top-up e-wallet atau menyisihkan tabungan. Di
                sakuin., transfer antardompet dan alokasi target tabungan
                dihitung terpisah agar tidak pernah terjadi double counting.
              </p>
            </div>
            <div className="lg:col-span-5 bg-white border border-[#241A16] rounded-xl p-6 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6E5E56]">
                Rumus Saldo Sakuin
              </p>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between py-2 border-b border-[#E2D5C5]">
                  <span>Total Saldo Seluruh Dompet</span>
                  <span className="font-bold">100% Uangmu</span>
                </div>
                <div className="flex justify-between py-2 border-b border-[#E2D5C5]">
                  <span>Alokasi Target Tabungan</span>
                  <span className="font-bold text-[#E99B35]">
                    Disisihkan
                  </span>
                </div>
                <div className="flex justify-between pt-2">
                  <span className="font-semibold">Tersedia Dibelanjakan</span>
                  <span className="font-bold text-[#2A7B6F]">
                    Saldo Bebas Pakai
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer Minimalis */}
      <footer className="border-t border-[#241A16]/15 bg-[#FAF2E8] py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-5">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Logo href="/" size="sm" />
              <span className="text-xs text-[#6E5E56]">
                Personal finance tracker untuk mahasiswa & anak muda.
              </span>
            </div>
            <div className="flex items-center gap-5 text-xs font-medium text-[#6E5E56]">
              <Link href="/login" className="hover:text-[#241A16]">
                Masuk
              </Link>
              <Link href="/register" className="hover:text-[#241A16]">
                Daftar
              </Link>
              <span>© {new Date().getFullYear()} sakuin.</span>
            </div>
          </div>
          <p className="text-[11px] leading-relaxed text-[#6E5E56] border-t border-[#241A16]/10 pt-4">
            <span className="font-semibold text-[#241A16]">
              Catatan privasi:
            </span>{" "}
            Sakuin mencatat kunjungan halaman secara terbatas (path halaman,
            waktu, dan ID akun atau ID pseudonim dalam cookie httpOnly dari
            server) untuk memahami penggunaan aplikasi. Isi transaksi, nominal
            saldo, query string, alamat IP, user agent, dan fingerprint perangkat
            tidak disimpan. Area admin dan autentikasi tidak dilacak.
          </p>
        </div>
      </footer>
    </div>
  );
}
