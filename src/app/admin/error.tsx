"use client";

import { useEffect } from "react";
import { AlertTriangle, RotateCcw, Wallet } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Admin area error:", error);
  }, [error]);

  return (
    <div className="min-h-[55vh] flex flex-col items-center justify-center text-center px-4">
      <span className="h-14 w-14 rounded-full bg-[#FBE9E7] border border-[#C94A38]/30 flex items-center justify-center">
        <AlertTriangle className="h-6 w-6 text-[#C94A38]" />
      </span>
      <h1 className="font-heading text-2xl font-extrabold text-[#241A16] mt-4">
        Data admin gagal dimuat
      </h1>
      <p className="text-sm text-[#6E5E56] mt-1.5 max-w-md">
        Terjadi kendala saat mengambil data dari Supabase. Periksa koneksi lalu
        coba lagi. Jika masalah berlanjut, pastikan migration admin sudah
        dijalankan.
      </p>
      {error.digest && (
        <p className="font-mono text-[11px] text-[#9A8A81] mt-2">
          Kode: {error.digest}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-center gap-2 mt-5">
        <Button type="button" onClick={reset}>
          <RotateCcw className="h-4 w-4" />
          Coba lagi
        </Button>
        <Button asChild variant="outline">
          <Link href="/dashboard">
            <Wallet className="h-4 w-4" />
            Dashboard keuangan
          </Link>
        </Button>
      </div>
    </div>
  );
}
