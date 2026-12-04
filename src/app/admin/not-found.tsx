import Link from "next/link";
import { UserRound, Users } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AdminNotFound() {
  return (
    <div className="min-h-[50vh] flex flex-col items-center justify-center text-center px-4">
      <span className="h-14 w-14 rounded-full bg-[#F3E7D7] border border-[#241A16]/15 flex items-center justify-center">
        <UserRound className="h-6 w-6 text-[#6E5E56]" />
      </span>
      <h1 className="font-heading text-2xl font-extrabold text-[#241A16] mt-4">
        Pengguna tidak ditemukan
      </h1>
      <p className="text-sm text-[#6E5E56] mt-1.5 max-w-md">
        Akun yang kamu cari tidak tersedia, sudah dihapus, atau bukan bagian dari
        data admin.
      </p>
      <Button asChild variant="outline" className="mt-5">
        <Link href="/admin/users">
          <Users className="h-4 w-4" />
          Kembali ke daftar pengguna
        </Link>
      </Button>
    </div>
  );
}
