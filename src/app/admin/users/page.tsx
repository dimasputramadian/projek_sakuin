import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, SearchX, UserRound, Users } from "lucide-react";
import { requireAdmin } from "@/lib/auth/require-admin";
import { fetchAdminUsers } from "@/lib/admin/data";
import { formatAdminDate } from "@/lib/admin/format";
import { AdminPagination } from "@/components/admin/admin-pagination";
import { AdminUserFilters } from "@/components/admin/admin-user-filters";
import { RoleBadge } from "@/components/admin/role-badge";
import { Button } from "@/components/ui/button";
import type { UserRole } from "@/types/database";

export const metadata: Metadata = {
  title: "Kelola Pengguna",
};

const PAGE_SIZE = 20;

type AdminUsersSearchParams = {
  q?: string | string[];
  role?: string | string[];
  page?: string | string[];
};

function firstValue(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

function parsePage(value: string): number {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed < 1) return 1;
  return Math.min(parsed, 10_000);
}

function parseRole(value: string): UserRole | null {
  return value === "admin" || value === "member" ? value : null;
}

function InitialBadge({ name }: { name: string }) {
  return (
    <span className="h-9 w-9 rounded-full bg-[#F3E7D7] border border-[#241A16]/10 flex items-center justify-center text-sm font-bold shrink-0">
      {(name || "?").slice(0, 1).toUpperCase()}
    </span>
  );
}

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<AdminUsersSearchParams>;
}) {
  await requireAdmin("/admin/users");

  const params = await searchParams;
  const search = firstValue(params.q).trim().slice(0, 120);
  const role = parseRole(firstValue(params.role));
  const requestedPage = parsePage(firstValue(params.page));

  const data = await fetchAdminUsers({
    search,
    role,
    page: requestedPage,
    pageSize: PAGE_SIZE,
  });

  const totalPages = Math.max(1, Math.ceil(data.total / PAGE_SIZE));
  const page = Math.min(data.page, totalPages);
  const hasFilter = search.length > 0 || role !== null;

  const emptyState = (
    <div className="py-16 px-6 text-center space-y-3">
      {hasFilter ? (
        <SearchX className="h-8 w-8 text-[#9A8A81] mx-auto" />
      ) : (
        <Users className="h-8 w-8 text-[#9A8A81] mx-auto" />
      )}
      <div>
        <p className="font-heading text-lg font-bold text-[#241A16]">
          {hasFilter
            ? "Tidak ada pengguna yang cocok."
            : "Belum ada pengguna terdaftar."}
        </p>
        <p className="text-sm text-[#6E5E56] mt-1">
          {hasFilter
            ? "Coba kata kunci lain atau reset filter role."
            : "Akun baru akan muncul di sini setelah pengguna mendaftar."}
        </p>
      </div>
      {hasFilter && (
        <Button asChild variant="outline" size="sm">
          <Link href="/admin/users">Reset pencarian</Link>
        </Button>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#241A16]/15">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#6E5E56]">
            Admin • Pengguna
          </p>
          <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-[#241A16] mt-1">
            Kelola pengguna
          </h1>
          <p className="text-sm text-[#6E5E56] mt-1.5 max-w-2xl">
            Cari akun berdasarkan nama atau email, lalu periksa role dan tanggal
            pendaftaran. Data keuangan pribadi tidak ditampilkan di area admin.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span className="rounded-full border border-[#E2D5C5] bg-white px-3 py-1.5 text-xs font-semibold text-[#6E5E56] tabular-nums">
            {data.total.toLocaleString("id-ID")} akun
          </span>
          <Button asChild variant="outline" size="sm">
            <Link href="/admin">Ringkasan</Link>
          </Button>
        </div>
      </header>

      <AdminUserFilters initialSearch={search} initialRole={role ?? ""} />

      <section className="rounded-xl border border-[#241A16]/15 bg-white overflow-hidden">
        {data.total > 0 && page < requestedPage ? (
          <div className="py-16 px-6 text-center space-y-3">
            <SearchX className="h-8 w-8 text-[#9A8A81] mx-auto" />
            <div>
              <p className="font-heading text-lg font-bold text-[#241A16]">
                Halaman tidak tersedia.
              </p>
              <p className="text-sm text-[#6E5E56] mt-1">
                Halaman {requestedPage} melewati jumlah halaman saat ini.
              </p>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/users">Kembali ke halaman 1</Link>
            </Button>
          </div>
        ) : data.users.length === 0 ? (
          emptyState
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <caption className="sr-only">
                  Daftar pengguna Sakuin beserta role dan tanggal pendaftaran
                </caption>
                <thead>
                  <tr className="border-b border-[#E2D5C5] bg-[#FBF6EE] text-left">
                    <th
                      scope="col"
                      className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-[#6E5E56]"
                    >
                      Pengguna
                    </th>
                    <th
                      scope="col"
                      className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-[#6E5E56]"
                    >
                      Role
                    </th>
                    <th
                      scope="col"
                      className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-[#6E5E56]"
                    >
                      Terdaftar
                    </th>
                    <th scope="col" className="px-5 py-3">
                      <span className="sr-only">Aksi</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2D5C5]">
                  {data.users.map((user) => (
                    <tr
                      key={user.user_id}
                      className="hover:bg-[#FBF6EE] transition-colors"
                    >
                      <td className="px-5 py-3.5">
                        <Link
                          href={`/admin/users/${user.user_id}`}
                          className="flex items-center gap-3 group min-w-0"
                        >
                          <InitialBadge name={user.full_name || user.email} />
                          <span className="min-w-0">
                            <span className="block font-semibold text-[#241A16] truncate group-hover:text-[#2A7B6F]">
                              {user.full_name}
                            </span>
                            <span className="block text-xs text-[#6E5E56] truncate">
                              {user.email}
                            </span>
                          </span>
                        </Link>
                      </td>
                      <td className="px-5 py-3.5">
                        <RoleBadge role={user.role} />
                      </td>
                      <td className="px-5 py-3.5 text-[#6E5E56] whitespace-nowrap">
                        {formatAdminDate(user.registered_at)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Link
                          href={`/admin/users/${user.user_id}`}
                          aria-label={`Buka detail ${user.full_name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2D5C5] text-[#6E5E56] hover:bg-[#F3E7D7] hover:text-[#241A16] transition-colors"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <ul className="md:hidden divide-y divide-[#E2D5C5]">
              {data.users.map((user) => (
                <li key={user.user_id}>
                  <Link
                    href={`/admin/users/${user.user_id}`}
                    className="flex items-center gap-3 px-4 py-4 active:bg-[#FBF6EE]"
                  >
                    <InitialBadge name={user.full_name || user.email} />
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-[#241A16] truncate">
                        {user.full_name}
                      </span>
                      <span className="block text-xs text-[#6E5E56] truncate">
                        {user.email}
                      </span>
                      <span className="mt-1.5 flex items-center gap-2">
                        <RoleBadge role={user.role} />
                        <span className="text-[11px] text-[#6E5E56]">
                          {formatAdminDate(user.registered_at)}
                        </span>
                      </span>
                    </span>
                    <ChevronRight className="h-4 w-4 text-[#9A8A81] shrink-0" />
                  </Link>
                </li>
              ))}
            </ul>

            <div className="px-4 sm:px-5">
              <AdminPagination
                page={page}
                totalPages={totalPages}
                total={data.total}
                pageSize={PAGE_SIZE}
                search={search}
                role={role}
              />
            </div>
          </>
        )}
      </section>

      {!hasFilter && data.total > 0 && (
        <p className="flex items-center gap-2 text-xs text-[#6E5E56]">
          <UserRound className="h-3.5 w-3.5" />
          Role hanya dapat diubah lewat SQL Editor Supabase oleh pemilik proyek.
        </p>
      )}
    </div>
  );
}
