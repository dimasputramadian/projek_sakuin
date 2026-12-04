import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowUpRight,
  CalendarDays,
  CalendarPlus,
  Users,
  UserRound,
  ShieldCheck,
  ChevronRight,
  UserPlus,
} from "lucide-react";
import { requireAdmin } from "@/lib/auth/require-admin";
import {
  fetchAdminDashboardStats,
  fetchAdminUsers,
} from "@/lib/admin/data";
import { formatAdminDate, formatAdminNumber } from "@/lib/admin/format";
import { formatTanggal, getTodayJakarta } from "@/lib/format";
import { AdminGrowthChart } from "@/components/admin/admin-growth-chart";
import { RoleBadge } from "@/components/admin/role-badge";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Ringkasan Admin",
};

export default async function AdminDashboardPage() {
  await requireAdmin("/admin");

  const [stats, recentUsers] = await Promise.all([
    fetchAdminDashboardStats(),
    fetchAdminUsers({ page: 1, pageSize: 6 }),
  ]);

  const statCards = [
    {
      label: "Total Pengguna",
      value: stats.total_users,
      hint: "Seluruh akun terdaftar",
      icon: Users,
      tone: "mint" as const,
    },
    {
      label: "Member",
      value: stats.member_count,
      hint: "Role member",
      icon: UserRound,
      tone: "default" as const,
    },
    {
      label: "Admin",
      value: stats.admin_count,
      hint: "Role admin",
      icon: ShieldCheck,
      tone: "orange" as const,
    },
    {
      label: "Daftar Hari Ini",
      value: stats.today_users,
      hint: "Waktu Asia/Jakarta",
      icon: CalendarPlus,
      tone: "default" as const,
    },
    {
      label: "Daftar Bulan Ini",
      value: stats.month_users,
      hint: "Bulan berjalan",
      icon: CalendarDays,
      tone: "default" as const,
    },
  ];

  const iconTone = {
    mint: "bg-[#E1F2F0] text-[#2A7B6F]",
    orange: "bg-[#FCECD4] text-[#241A16]",
    default: "bg-[#F3E7D7] text-[#241A16]",
  };

  const hasUsers = stats.total_users > 0;

  return (
    <div className="space-y-8">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#241A16]/15">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#6E5E56]">
            Admin • Ringkasan
          </p>
          <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-[#241A16] mt-1">
            Ringkasan pengguna
          </h1>
          <p className="text-sm text-[#6E5E56] mt-1.5">
            Data per {formatTanggal(getTodayJakarta(), true)}. Angka diambil
            langsung dari Supabase Auth dan tabel role.
          </p>
        </div>

        <Button asChild variant="outline">
          <Link href="/admin/users">
            <Users className="h-4 w-4" />
            Kelola pengguna
          </Link>
        </Button>
      </header>

      <section
        aria-label="Statistik pengguna"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4"
      >
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-xl border border-[#241A16]/15 bg-white p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#6E5E56]">
                  {card.label}
                </p>
                <span
                  className={`h-8 w-8 rounded-lg border border-[#241A16]/10 flex items-center justify-center shrink-0 ${iconTone[card.tone]}`}
                >
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="font-heading text-3xl font-extrabold tabular-nums mt-2">
                {formatAdminNumber(card.value)}
              </p>
              <p className="text-[11px] text-[#6E5E56] mt-1">{card.hint}</p>
            </div>
          );
        })}
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl border border-[#241A16] bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
            <div>
              <h2 className="font-heading text-lg font-bold text-[#241A16]">
                Pertumbuhan Pengguna
              </h2>
              <p className="text-xs text-[#6E5E56]">
                12 bulan terakhir — total kumulatif dan pendaftar baru.
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs font-medium text-[#6E5E56]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#E99B35] border border-[#241A16]/20" />
                Baru
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#9ACEC8] border border-[#241A16]/30" />
                Total
              </span>
            </div>
          </div>

          {hasUsers ? (
            <AdminGrowthChart data={stats.growth} />
          ) : (
            <div className="h-72 flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-[#E2D5C5] text-center px-6">
              <Users className="h-6 w-6 text-[#9A8A81]" />
              <p className="text-sm font-semibold text-[#241A16]">
                Belum ada pengguna terdaftar.
              </p>
              <p className="text-xs text-[#6E5E56]">
                Grafik akan muncul setelah akun pertama dibuat.
              </p>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-xl border border-[#241A16]/15 bg-white p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-heading text-lg font-bold text-[#241A16]">
                Pengguna Terbaru
              </h2>
              <p className="text-xs text-[#6E5E56]">Enam pendaftar terakhir.</p>
            </div>
            <Link
              href="/admin/users"
              className="text-xs font-semibold text-[#6E5E56] hover:text-[#241A16] inline-flex items-center gap-0.5 shrink-0"
            >
              Semua
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recentUsers.users.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <UserPlus className="h-6 w-6 text-[#9A8A81] mx-auto" />
              <p className="text-sm text-[#6E5E56]">
                Belum ada pengguna terdaftar.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E2D5C5]">
              {recentUsers.users.map((user) => (
                <Link
                  key={user.user_id}
                  href={`/admin/users/${user.user_id}`}
                  className="flex items-center gap-3 py-3 group"
                >
                  <span className="h-9 w-9 rounded-full bg-[#F3E7D7] border border-[#241A16]/10 flex items-center justify-center text-sm font-bold shrink-0">
                    {(user.full_name || user.email || "?").slice(0, 1).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold truncate group-hover:text-[#2A7B6F]">
                      {user.full_name}
                    </p>
                    <p className="text-xs text-[#6E5E56] truncate">
                      {user.email}
                    </p>
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    <RoleBadge role={user.role} />
                    <p className="text-[11px] text-[#6E5E56]">
                      {formatAdminDate(user.registered_at)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}

          <div className="mt-4 pt-4 border-t border-[#E2D5C5]">
            <Link
              href="/admin/users"
              className="text-xs font-semibold text-[#2A7B6F] inline-flex items-center gap-1 hover:underline"
            >
              Buka manajemen pengguna
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
