import type { Metadata } from "next";
import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Eye,
  EyeOff,
  MonitorSmartphone,
  ShieldCheck,
  UserCheck,
  UserRound,
  Users,
} from "lucide-react";
import { requireAdmin } from "@/lib/auth/require-admin";
import { fetchAdminAnalytics } from "@/lib/admin/analytics-data";
import { formatAdminDateTime, formatAdminNumber } from "@/lib/admin/format";
import { getAnalyticsPageLabel } from "@/lib/analytics";
import {
  AnalyticsDailyChart,
  AnalyticsMonthlyChart,
} from "@/components/admin/analytics-charts";
import { RoleBadge } from "@/components/admin/role-badge";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Analitik Pengunjung",
};

const PERIOD_OPTIONS = [7, 30, 90] as const;
const DEFAULT_PERIOD = 30;

function parsePeriod(value: string | string[] | undefined): number {
  const raw = Array.isArray(value) ? value[0] : value;
  const parsed = Number.parseInt(raw ?? "", 10);
  return PERIOD_OPTIONS.includes(parsed as (typeof PERIOD_OPTIONS)[number])
    ? parsed
    : DEFAULT_PERIOD;
}

export default async function AdminAnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string | string[] }>;
}) {
  await requireAdmin("/admin/analytics");

  const params = await searchParams;
  const period = parsePeriod(params.period);
  const data = await fetchAdminAnalytics(period);

  const guestShare =
    data.period_page_views > 0
      ? Math.round((data.guest_page_views / data.period_page_views) * 100)
      : 0;
  const memberShare =
    data.period_page_views > 0
      ? 100 - guestShare
      : 0;

  const statCards = [
    {
      label: "Total Page View",
      value: formatAdminNumber(data.total_page_views),
      hint: "Sejak pelacakan diaktifkan",
      icon: Eye,
      tone: "mint" as const,
    },
    {
      label: `Page View ${period} Hari`,
      value: formatAdminNumber(data.period_page_views),
      hint: "Kunjungan halaman pada periode",
      icon: Activity,
      tone: "orange" as const,
    },
    {
      label: "Pengunjung Unik",
      value: formatAdminNumber(data.unique_visitors),
      hint: "Perkiraan via ID pseudonim",
      icon: Users,
      tone: "default" as const,
    },
    {
      label: "User Aktif",
      value: formatAdminNumber(data.active_users),
      hint: "Akun terdaftar yang membuka halaman",
      icon: UserCheck,
      tone: "mint" as const,
    },
  ];

  const iconTone = {
    mint: "bg-[#E1F2F0] text-[#2A7B6F]",
    orange: "bg-[#FCECD4] text-[#241A16]",
    default: "bg-[#F3E7D7] text-[#241A16]",
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#241A16]/15">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#6E5E56]">
            Admin • Analitik
          </p>
          <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-[#241A16] mt-1">
            Analitik pengunjung
          </h1>
          <p className="text-sm text-[#6E5E56] mt-1.5 max-w-2xl">
            Ringkasan kunjungan halaman publik dan member. Tidak ada isi
            transaksi, saldo, alamat IP, atau fingerprint perangkat yang
            disimpan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#6E5E56]">Periode</span>
          {PERIOD_OPTIONS.map((option) => (
            <Link
              key={option}
              href={
                option === DEFAULT_PERIOD
                  ? "/admin/analytics"
                  : `/admin/analytics?period=${option}`
              }
              aria-current={period === option ? "true" : undefined}
              className={cn(
                "rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
                period === option
                  ? "border-[#241A16] bg-[#241A16] text-[#FAF2E8]"
                  : "border-[#E2D5C5] bg-white text-[#6E5E56] hover:bg-[#F3E7D7]"
              )}
            >
              {option} hari
            </Link>
          ))}
        </div>
      </header>

      <section
        aria-label="Statistik utama analitik"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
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
                {card.value}
              </p>
              <p className="text-[11px] text-[#6E5E56] mt-1">{card.hint}</p>
            </div>
          );
        })}
      </section>

      <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-8 rounded-xl border border-[#241A16]/15 bg-white p-5">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <div>
              <h2 className="font-heading text-lg font-bold text-[#241A16]">
                Kunjungan harian
              </h2>
              <p className="text-xs text-[#6E5E56]">
                Page view dan perkiraan pengunjung unik per hari.
              </p>
            </div>
            <span className="rounded-full border border-[#E2D5C5] bg-[#FBF6EE] px-3 py-1 text-xs font-semibold text-[#6E5E56]">
              {period} hari terakhir
            </span>
          </div>
          <AnalyticsDailyChart data={data.daily} />
        </div>

        <div className="xl:col-span-4 rounded-xl border border-[#241A16]/15 bg-white p-5 space-y-5">
          <div>
            <h2 className="font-heading text-lg font-bold text-[#241A16]">
              Tamu vs member
            </h2>
            <p className="text-xs text-[#6E5E56]">
              Berdasarkan page view pada periode terpilih.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-[#E2D5C5] bg-[#FBF6EE] p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6E5E56]">
                Tamu
              </p>
              <p className="font-heading text-2xl font-extrabold tabular-nums mt-1">
                {formatAdminNumber(data.guest_page_views)}
              </p>
              <p className="text-[11px] text-[#6E5E56]">
                {formatAdminNumber(data.unique_guests)} pengunjung unik
              </p>
            </div>
            <div className="rounded-lg border border-[#E2D5C5] bg-[#E1F2F0] p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6E5E56]">
                Member
              </p>
              <p className="font-heading text-2xl font-extrabold tabular-nums mt-1">
                {formatAdminNumber(data.authenticated_page_views)}
              </p>
              <p className="text-[11px] text-[#6E5E56]">
                {formatAdminNumber(data.unique_authenticated)} akun aktif
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-[#6E5E56]">
              <span>Proporsi kunjungan</span>
              <span className="tabular-nums">
                {memberShare}% member / {guestShare}% tamu
              </span>
            </div>
            <div className="h-3 rounded-full bg-[#9ACEC8] border border-[#241A16]/15 overflow-hidden">
              <div
                className="h-full bg-[#E99B35]"
                style={{ width: `${guestShare}%` }}
              />
            </div>
          </div>

          <div className="rounded-lg border border-[#E2D5C5] bg-white p-3 flex items-start gap-2.5">
            <MonitorSmartphone className="h-4 w-4 text-[#6E5E56] mt-0.5 shrink-0" />
            <p className="text-[11px] text-[#6E5E56] leading-relaxed">
              Pengunjung unik adalah perkiraan berbasis ID pseudonim di browser
              dan ID akun untuk pengguna login. Angka ini bukan hitungan orang
              secara pasti.
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-[#241A16]/15 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            <h2 className="font-heading text-lg font-bold text-[#241A16]">
              Tren bulanan
            </h2>
            <p className="text-xs text-[#6E5E56]">
              Page view dan pengunjung unik 12 bulan terakhir.
            </p>
          </div>
          <BarChart3 className="h-5 w-5 text-[#6E5E56]" />
        </div>
        <AnalyticsMonthlyChart data={data.monthly} />
      </section>

      <section className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <div className="xl:col-span-7 rounded-xl border border-[#241A16]/15 bg-white overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#E2D5C5]">
            <div>
              <h2 className="font-heading text-lg font-bold text-[#241A16]">
                Halaman populer
              </h2>
              <p className="text-xs text-[#6E5E56]">
                Berdasarkan page view {period} hari terakhir.
              </p>
            </div>
            <BarChart3 className="h-4 w-4 text-[#6E5E56]" />
          </div>

          {data.popular_pages.length === 0 ? (
            <div className="py-14 px-6 text-center">
              <EyeOff className="h-8 w-8 text-[#9A8A81] mx-auto" />
              <p className="font-heading text-lg font-bold text-[#241A16] mt-3">
                Belum ada kunjungan tercatat.
              </p>
              <p className="text-sm text-[#6E5E56] mt-1">
                Data akan muncul setelah pengunjung membuka halaman publik atau
                member.
              </p>
            </div>
          ) : (
            <ol className="divide-y divide-[#E2D5C5]">
              {data.popular_pages.map((page, index) => {
                const maxViews = data.popular_pages[0]?.page_views || 1;
                const width = Math.max(
                  3,
                  Math.round((page.page_views / maxViews) * 100)
                );

                return (
                  <li key={page.path} className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <span className="h-6 w-6 shrink-0 rounded-full border border-[#E2D5C5] bg-[#FBF6EE] inline-flex items-center justify-center text-[11px] font-bold text-[#6E5E56] tabular-nums">
                        {index + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-sm font-semibold text-[#241A16] truncate">
                            {getAnalyticsPageLabel(page.path)}
                          </p>
                          <p className="text-xs font-semibold text-[#6E5E56] tabular-nums shrink-0">
                            {formatAdminNumber(page.page_views)} view
                          </p>
                        </div>
                        <p className="text-[11px] text-[#6E5E56] truncate">
                          {page.path} •{" "}
                          {formatAdminNumber(page.unique_visitors)} pengunjung
                        </p>
                        <div className="mt-1.5 h-1.5 rounded-full bg-[#F3E7D7] overflow-hidden">
                          <div
                            className="h-full bg-[#9ACEC8]"
                            style={{ width: `${width}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        <div className="xl:col-span-5 rounded-xl border border-[#241A16]/15 bg-white overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#E2D5C5]">
            <div>
              <h2 className="font-heading text-lg font-bold text-[#241A16]">
                User terakhir aktif
              </h2>
              <p className="text-xs text-[#6E5E56]">
                Akun terdaftar pada {period} hari terakhir.
              </p>
            </div>
            <UserRound className="h-4 w-4 text-[#6E5E56]" />
          </div>

          {data.active_registered_users.length === 0 ? (
            <div className="py-14 px-6 text-center">
              <UserRound className="h-8 w-8 text-[#9A8A81] mx-auto" />
              <p className="font-heading text-lg font-bold text-[#241A16] mt-3">
                Belum ada user aktif.
              </p>
              <p className="text-sm text-[#6E5E56] mt-1">
                Aktivitas akun terdaftar akan tampil di sini.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#E2D5C5]">
              {data.active_registered_users.map((user) => (
                <li key={user.user_id} className="px-5 py-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        href={`/admin/users/${user.user_id}`}
                        className="inline-flex items-center gap-1 text-sm font-semibold text-[#241A16] hover:text-[#2A7B6F] truncate max-w-full"
                      >
                        <span className="truncate">{user.full_name}</span>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                      </Link>
                      <p className="text-[11px] text-[#6E5E56] break-all">
                        {user.email}
                      </p>
                    </div>
                    <RoleBadge role={user.role} />
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#6E5E56]">
                    <span>Aktif {formatAdminDateTime(user.last_active_at)}</span>
                    <span className="tabular-nums">
                      {formatAdminNumber(user.page_views)} page view
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="rounded-xl border border-[#E2D5C5] bg-[#FBF6EE] p-5">
        <div className="flex items-start gap-3">
          <span className="h-9 w-9 rounded-lg bg-[#E1F2F0] text-[#2A7B6F] border border-[#241A16]/10 flex items-center justify-center shrink-0">
            <ShieldCheck className="h-4 w-4" />
          </span>
          <div>
            <h2 className="font-heading text-base font-bold text-[#241A16]">
              Batas data yang dilacak
            </h2>
            <p className="text-sm text-[#6E5E56] mt-1 leading-relaxed">
              Sakuin hanya mencatat path halaman yang diizinkan, waktu, ID akun
              terautentikasi, dan ID pseudonim untuk tamu. Query string, isi
              transaksi, nominal saldo, alamat IP, user agent, dan fingerprint
              perangkat tidak disimpan. Area admin, autentikasi, dan API tidak
              dilacak.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
