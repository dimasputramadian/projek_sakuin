import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  ChevronRight,
  Fingerprint,
  Mail,
  ShieldCheck,
  UserRound,
  Wallet,
} from "lucide-react";
import { requireAdmin } from "@/lib/auth/require-admin";
import { fetchAdminUser } from "@/lib/admin/data";
import { formatAdminDateTime } from "@/lib/admin/format";
import { RoleBadge } from "@/components/admin/role-badge";

export const metadata: Metadata = {
  title: "Detail Pengguna",
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export default async function AdminUserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin("/admin/users");

  const { id } = await params;
  if (!UUID_PATTERN.test(id)) {
    notFound();
  }

  const user = await fetchAdminUser(id);
  if (!user) {
    notFound();
  }

  const initial = (user.full_name || user.email || "?").slice(0, 1).toUpperCase();

  return (
    <div className="space-y-6">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs">
        <Link
          href="/admin"
          className="text-[#6E5E56] hover:text-[#241A16] font-medium"
        >
          Ringkasan
        </Link>
        <ChevronRight className="h-3 w-3 text-[#9A8A81]" />
        <Link
          href="/admin/users"
          className="text-[#6E5E56] hover:text-[#241A16] font-medium"
        >
          Pengguna
        </Link>
        <ChevronRight className="h-3 w-3 text-[#9A8A81]" />
        <span className="text-[#241A16] font-semibold truncate max-w-[12rem]">
          {user.full_name}
        </span>
      </nav>

      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#241A16]/15">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#6E5E56]">
            Admin • Detail Pengguna
          </p>
          <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-[#241A16] mt-1 break-words">
            {user.full_name}
          </h1>
          <p className="text-sm text-[#6E5E56] mt-1.5 break-all">{user.email}</p>
        </div>

        <Link
          href="/admin/users"
          className="inline-flex items-center gap-2 self-start sm:self-auto rounded-lg border border-[#241A16] bg-white px-3 py-2 text-sm font-semibold text-[#241A16] hover:bg-[#F3E7D7] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Semua pengguna
        </Link>
      </header>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-xl border border-[#241A16] bg-white p-6">
          <div className="flex items-center gap-4">
            <span className="h-16 w-16 rounded-full bg-[#9ACEC8] border border-[#241A16]/20 flex items-center justify-center text-2xl font-extrabold shrink-0">
              {initial}
            </span>
            <div className="min-w-0">
              <p className="font-heading text-xl font-bold text-[#241A16] break-words">
                {user.full_name}
              </p>
              <div className="mt-1.5">
                <RoleBadge role={user.role} />
              </div>
            </div>
          </div>

          <dl className="mt-6 space-y-4">
            <div className="flex items-start gap-3">
              <dt className="sr-only">Email</dt>
              <Mail className="h-4 w-4 text-[#6E5E56] mt-0.5 shrink-0" />
              <dd className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6E5E56]">
                  Email
                </p>
                <p className="text-sm font-medium text-[#241A16] break-all">
                  {user.email}
                </p>
              </dd>
            </div>

            <div className="flex items-start gap-3">
              <dt className="sr-only">Terdaftar</dt>
              <CalendarDays className="h-4 w-4 text-[#6E5E56] mt-0.5 shrink-0" />
              <dd>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6E5E56]">
                  Terdaftar
                </p>
                <p className="text-sm font-medium text-[#241A16]">
                  {formatAdminDateTime(user.registered_at)}
                </p>
              </dd>
            </div>

            <div className="flex items-start gap-3">
              <dt className="sr-only">Role</dt>
              <ShieldCheck className="h-4 w-4 text-[#6E5E56] mt-0.5 shrink-0" />
              <dd>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6E5E56]">
                  Role aplikasi
                </p>
                <p className="text-sm font-medium text-[#241A16]">
                  {user.role === "admin" ? "Admin" : "Member"}
                </p>
              </dd>
            </div>

            <div className="flex items-start gap-3">
              <dt className="sr-only">ID pengguna</dt>
              <Fingerprint className="h-4 w-4 text-[#6E5E56] mt-0.5 shrink-0" />
              <dd className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6E5E56]">
                  ID pengguna
                </p>
                <p className="font-mono text-xs text-[#241A16] break-all">
                  {user.user_id}
                </p>
              </dd>
            </div>
          </dl>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-xl border border-[#E2D5C5] bg-[#FBF6EE] p-5">
            <div className="flex items-start gap-3">
              <span className="h-9 w-9 rounded-lg bg-[#E1F2F0] text-[#2A7B6F] border border-[#241A16]/10 flex items-center justify-center shrink-0">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <div>
                <h2 className="font-heading text-base font-bold text-[#241A16]">
                  Batas akses admin
                </h2>
                <p className="text-sm text-[#6E5E56] mt-1 leading-relaxed">
                  Admin hanya dapat melihat identitas dasar akun: nama, email,
                  role, dan tanggal pendaftaran. Dompet, transaksi, tabungan, dan
                  laporan keuangan pengguna lain tidak dapat diakses dari area
                  ini.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[#E2D5C5] bg-white p-5">
            <div className="flex items-start gap-3">
              <span className="h-9 w-9 rounded-lg bg-[#F3E7D7] text-[#241A16] border border-[#241A16]/10 flex items-center justify-center shrink-0">
                <UserRound className="h-4 w-4" />
              </span>
              <div>
                <h2 className="font-heading text-base font-bold text-[#241A16]">
                  Perubahan role
                </h2>
                <p className="text-sm text-[#6E5E56] mt-1 leading-relaxed">
                  Role tidak dapat diubah dari UI. Promosi atau penurunan role
                  dilakukan lewat SQL Editor Supabase oleh pemilik proyek agar
                  tidak ada jalur eskalasi hak akses dari aplikasi.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[#E2D5C5] bg-white p-5 flex items-start gap-3">
            <span className="h-9 w-9 rounded-lg bg-[#FCECD4] text-[#241A16] border border-[#241A16]/10 flex items-center justify-center shrink-0">
              <Wallet className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-heading text-base font-bold text-[#241A16]">
                Dashboard keuangan tetap terpisah
              </h2>
              <p className="text-sm text-[#6E5E56] mt-1 leading-relaxed">
                Sebagai admin, kamu tetap bisa membuka dashboard keuangan pribadi
                milikmu sendiri lewat navigasi admin.
              </p>
              <Link
                href="/dashboard"
                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#2A7B6F] hover:underline"
              >
                Buka dashboard keuangan
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
