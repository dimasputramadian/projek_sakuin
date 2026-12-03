"use client";

import Link from "next/link";
import { WifiOff, RefreshCw, ShieldAlert } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export default function OfflinePage() {
  return (
    <div className="min-h-screen bg-[#FAF2E8] text-[#241A16] flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-[#241A16] bg-white p-6 sm:p-8 shadow-[4px_4px_0px_#241A16] space-y-6 text-center">
        <div className="flex justify-center">
          <Logo href="/" size="md" />
        </div>

        <div className="mx-auto w-14 h-14 rounded-2xl bg-[#FCECD4] border border-[#241A16] flex items-center justify-center">
          <WifiOff className="h-7 w-7 text-[#241A16]" />
        </div>

        <div className="space-y-2">
          <h1 className="font-heading text-2xl font-extrabold text-[#241A16]">
            Koneksi Internet Terputus
          </h1>
          <p className="text-sm text-[#6E5E56] leading-relaxed">
            Saat ini kamu sedang offline. Halaman dan data keuanganmu tetap aman
            di server, namun tidak dapat dimuat tanpa koneksi internet.
          </p>
        </div>

        <div className="rounded-xl border border-[#241A16]/20 bg-[#E1F2F0] p-4 text-left flex items-start gap-3">
          <ShieldAlert className="h-5 w-5 text-[#241A16] shrink-0 mt-0.5" />
          <p className="text-xs text-[#241A16] leading-relaxed">
            <strong>Perlindungan Konsistensi Saldo:</strong> Pencatatan
            transaksi, transfer, dan alokasi tabungan dinonaktifkan saat
            offline agar saldo dompetmu selalu akurat dan bebas selisih.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
          <Button
            type="button"
            className="flex-1"
            onClick={() => window.location.reload()}
          >
            <RefreshCw className="h-4 w-4" />
            Coba Muat Ulang
          </Button>
          <Button asChild variant="outline" className="flex-1">
            <Link href="/dashboard">Ke Dashboard</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
